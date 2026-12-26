-- Copies the data of the previous system (how-api) into this database.
--
-- Before running it:
--   1. Boot the API once on the new, empty database with MIGRATE_ON_BOOT=true
--      and SEED_ON_BOOT=false. That creates the public and authula tables.
--   2. Stop the API, and keep the previous system from writing.
--
--   export LEGACY_HOST=... LEGACY_PORT=5432 LEGACY_DB=... LEGACY_USER=... LEGACY_PASSWORD=...
--   export LEGACY_TIMEZONE=Asia/Jakarta   # TYPEORM_TIMEZONE of the previous system
--   psql "$DB_DSN" -X -f scripts/import_legacy.sql
--
-- LEGACY_HOST is resolved by the PostgreSQL server, not by this machine. The
-- role running this needs the right to create the postgres_fdw extension.
--
-- Everything happens in one transaction: it is all imported or nothing is. The
-- legacy database is only read, over a connection that refuses writes. Rows
-- the new schema cannot hold are listed and stop the import; nothing is
-- dropped or changed silently. Sessions are not imported, so everybody signs in
-- again; passwords keep working.
--
-- The previous system used random (version 4) ids. Each one becomes a version 7
-- id that carries the row's created_at, in every column that refers to it. Two
-- kinds of rows keep their id: the built-in roles, which the code names, and
-- transactions not paid yet, whose id Midtrans sends back as the order_id.

\set ON_ERROR_STOP on
\getenv legacy_host LEGACY_HOST
\getenv legacy_port LEGACY_PORT
\getenv legacy_db LEGACY_DB
\getenv legacy_user LEGACY_USER
\getenv legacy_password LEGACY_PASSWORD
\getenv legacy_timezone LEGACY_TIMEZONE

BEGIN;

-- The legacy columns have no time zone. Assigning them to timestamptz columns
-- reads them in the session's zone.
SET LOCAL timezone = :'legacy_timezone';

CREATE EXTENSION IF NOT EXISTS postgres_fdw;
CREATE SERVER legacy_server FOREIGN DATA WRAPPER postgres_fdw
  OPTIONS (host :'legacy_host', port :'legacy_port', dbname :'legacy_db', options '-c default_transaction_read_only=on', fetch_size '5000');
CREATE USER MAPPING FOR CURRENT_USER SERVER legacy_server OPTIONS (user :'legacy_user', password :'legacy_password');
CREATE SCHEMA legacy_remote;
IMPORT FOREIGN SCHEMA public LIMIT TO (
  roles, uploads, users, categories, instructors, webinars, webinar_attendances, webinar_enrolls, webinar_log_attendances,
  webinar_batches, webinar_privates, webinar_private_plans, webinar_private_members, webinar_private_attendances,
  webinar_private_enrolls, transactions, transaction_details, webinar_invoice_members
) FROM SERVER legacy_server INTO legacy_remote;

-- Work on a local copy: its ids are rewritten below.
CREATE SCHEMA legacy;
SELECT format('CREATE UNLOGGED TABLE legacy.%I AS SELECT * FROM legacy_remote.%I', foreign_table_name, foreign_table_name)
FROM information_schema.foreign_tables WHERE foreign_table_schema = 'legacy_remote' \gexec

-- The previous API stringified some JSON before saving it (plan features, payment
-- callbacks), so the column holds a string with the document inside. Unwrap it.
SELECT format($sql$
  UPDATE legacy.%1$I SET %2$I = (%2$I #>> '{}')::json
  WHERE json_typeof(%2$I) = 'string' AND (%2$I #>> '{}') ~ '^\s*[[{]' AND pg_input_is_valid(%2$I #>> '{}', 'json')
$sql$, table_name, column_name)
FROM information_schema.columns WHERE table_schema = 'legacy' AND data_type = 'json' \gexec

-- Preflight ------------------------------------------------------------------

CREATE TEMP TABLE problems (problem TEXT, detail TEXT) ON COMMIT DROP;

INSERT INTO problems
SELECT 'this database already has ' || name, total || ' rows; import into an empty one'
FROM (
  SELECT 'users', (SELECT count(*) FROM public.users)
  UNION ALL SELECT 'accounts', (SELECT count(*) FROM authula.users)
  UNION ALL SELECT 'categories', (SELECT count(*) FROM public.categories)
  UNION ALL SELECT 'webinars', (SELECT count(*) FROM public.webinars)
  UNION ALL SELECT 'transactions', (SELECT count(*) FROM public.transactions)
) existing (name, total)
WHERE total > 0;

INSERT INTO problems
SELECT 'several users share an email', lower(trim(email)) || ': ' || string_agg(id::text, ', ' ORDER BY created_at)
FROM legacy.users WHERE trim(email) <> '' GROUP BY lower(trim(email)) HAVING count(*) > 1;

INSERT INTO problems
SELECT 'several live roles share a name', lower(name) || ': ' || string_agg(id::text, ', ')
FROM legacy.roles WHERE deleted_at IS NULL GROUP BY lower(name) HAVING count(*) > 1;

INSERT INTO problems
SELECT 'several live ' || kind || ' share a slug', slug || ': ' || string_agg(id::text, ', ' ORDER BY created_at)
FROM (
  SELECT 'webinars' AS kind, id, slug, created_at FROM legacy.webinars WHERE deleted_at IS NULL
  UNION ALL SELECT 'private webinars', id, slug, created_at FROM legacy.webinar_privates WHERE deleted_at IS NULL
) slugs GROUP BY kind, slug HAVING count(*) > 1;

INSERT INTO problems
SELECT 'a user has several live memberships of one batch', 'user ' || user_id || ', batch ' || webinar_batch_id || ': ' || string_agg(id::text, ', ' ORDER BY created_at)
FROM legacy.webinar_private_members WHERE deleted_at IS NULL GROUP BY user_id, webinar_batch_id HAVING count(*) > 1;

INSERT INTO problems
SELECT 'a member attended one session several times', 'member ' || a.webinar_private_member_id || ': ' || string_agg(a.id::text, ', ')
FROM legacy.webinar_private_attendances a
JOIN legacy.webinar_private_members m ON m.id = a.webinar_private_member_id
WHERE a.deleted_at IS NULL AND m.webinar_private_id IS NOT NULL
GROUP BY a.webinar_private_member_id HAVING count(*) > 1;

INSERT INTO problems
SELECT 'an amount is negative or not whole rupiah', source || ' ' || id || ': ' || amount
FROM (
  SELECT 'transactions.total' AS source, id, total AS amount FROM legacy.transactions
  UNION ALL SELECT 'transactions.voucher_nominal', id, voucher_nominal FROM legacy.transactions
  UNION ALL SELECT 'webinar_privates.recording_price', id, recording_price FROM legacy.webinar_privates
  UNION ALL SELECT 'webinar_private_plans.discount', id, discount FROM legacy.webinar_private_plans
  UNION ALL SELECT 'webinar_private_plans.base_price', id, base_price FROM legacy.webinar_private_plans
  UNION ALL SELECT 'webinar_private_plans.selling_price', id, selling_price FROM legacy.webinar_private_plans
  UNION ALL SELECT 'instructors.balance', id, balance FROM legacy.instructors
  UNION ALL SELECT 'instructors.total_withdraw', id, total_withdraw FROM legacy.instructors
  UNION ALL SELECT 'instructors.total_withdraw_fee', id, total_withdraw_fee FROM legacy.instructors
) amounts WHERE amount <> trunc(amount) OR amount < 0;

INSERT INTO problems
SELECT 'a value is not one the new schema accepts', source || ' ' || id || ': ' || coalesce(value, 'NULL')
FROM (
  SELECT 'instructors.status' AS source, id, status AS value, ARRAY['LECTURER', 'ASSISTANT'] AS accepted FROM legacy.instructors
  UNION ALL SELECT 'webinar_batches.type', id, type, ARRAY['PRIVATE', 'EXPRESS', 'EXCLUSIVE', 'REGULAR'] FROM legacy.webinar_batches
  UNION ALL SELECT 'webinar_log_attendances.type', id, type, ARRAY['MINI_COURSE', 'PRIVATE'] FROM legacy.webinar_log_attendances
  UNION ALL SELECT 'transactions.payment_status', id, payment_status, ARRAY['pending', 'success', 'settlement', 'paid', 'failed', 'canceled'] FROM legacy.transactions
  UNION ALL SELECT 'webinar_private_plans.features', id, json_typeof(features), ARRAY['array'] FROM legacy.webinar_private_plans
  UNION ALL SELECT 'webinar_log_attendances.webinar', id, json_typeof(webinar), ARRAY['object'] FROM legacy.webinar_log_attendances
) checked WHERE value IS NULL OR value <> ALL (accepted);

SELECT * FROM problems ORDER BY problem, detail;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM problems) THEN
    RAISE EXCEPTION 'nothing was imported: fix the problems listed above in the legacy data and run this again';
  END IF;
END $$;

-- New ids --------------------------------------------------------------------

CREATE TEMP TABLE id_map (old_id UUID PRIMARY KEY, new_id UUID NOT NULL UNIQUE) ON COMMIT DROP;

-- The shift is in seconds because an interval with days would follow the
-- daylight saving changes of the session's zone.
SELECT format($sql$
  INSERT INTO id_map
  SELECT id, uuidv7(make_interval(secs => extract(epoch FROM created_at::timestamptz - clock_timestamp())::float8))
  FROM legacy.%I
  WHERE uuid_extract_version(id) IS DISTINCT FROM 7
    AND id NOT IN (SELECT id FROM public.roles)
    AND id NOT IN (SELECT id FROM legacy.transactions WHERE payment_status NOT IN ('success', 'settlement', 'paid'))
  ON CONFLICT (old_id) DO NOTHING
$sql$, table_name)
FROM information_schema.tables WHERE table_schema = 'legacy' \gexec
ANALYZE id_map;

-- Every uuid column of the copy, primary and foreign keys alike.
SELECT format('UPDATE legacy.%I t SET %I = m.new_id FROM id_map m WHERE m.old_id = t.%I', table_name, column_name, column_name)
FROM information_schema.columns WHERE table_schema = 'legacy' AND data_type = 'uuid' \gexec

-- Invoices hold copies of rows, ids included. Only the top level is rewritten:
-- the payment_callback inside is Midtrans' own record and keeps its order_id.
CREATE FUNCTION pg_temp.with_new_ids(doc JSONB) RETURNS JSONB LANGUAGE sql STABLE AS $$
  SELECT jsonb_object_agg(e.key, coalesce(to_jsonb(m.new_id), e.value))
  FROM jsonb_each(doc) e
  LEFT JOIN id_map m ON m.old_id = CASE WHEN pg_input_is_valid(e.value #>> '{}', 'uuid') THEN (e.value #>> '{}')::uuid END
$$;
UPDATE legacy.webinar_invoice_members SET webinar_batch = pg_temp.with_new_ids(webinar_batch::jsonb) WHERE json_typeof(webinar_batch) = 'object';
UPDATE legacy.webinar_invoice_members SET webinar_plan = pg_temp.with_new_ids(webinar_plan::jsonb) WHERE json_typeof(webinar_plan) = 'object';
UPDATE legacy.webinar_invoice_members SET transaction = pg_temp.with_new_ids(transaction::jsonb) WHERE json_typeof(transaction) = 'object';

-- Import ---------------------------------------------------------------------

INSERT INTO public.roles (id, created_at, updated_at, deleted_at, name)
SELECT id, created_at, updated_at, deleted_at, name FROM legacy.roles
ON CONFLICT (id) DO UPDATE SET created_at = EXCLUDED.created_at, updated_at = EXCLUDED.updated_at, name = EXCLUDED.name;

INSERT INTO public.uploads (id, created_at, updated_at, deleted_at, key_file, filename, mimetype, size)
SELECT id, created_at, updated_at, deleted_at, key_file, filename, mimetype, size FROM legacy.uploads;

INSERT INTO public.users (id, created_at, updated_at, deleted_at, fullname, email, phone, address, wallet_address, is_active, is_blocked, role_id, upload_id)
SELECT id, created_at, updated_at, deleted_at, fullname, nullif(lower(trim(email)), ''), phone, address, wallet_address, is_active, is_blocked, role_id, upload_id
FROM legacy.users;

-- Authula signs in by email, so a user without one gets no account there. It
-- stores UTC in columns without a time zone.
INSERT INTO authula.users (id, created_at, updated_at, name, email, email_verified)
SELECT id, created_at AT TIME ZONE 'UTC', updated_at AT TIME ZONE 'UTC', fullname, email, is_active
FROM public.users WHERE email IS NOT NULL;

INSERT INTO authula.accounts (user_id, account_id, provider_id, password)
SELECT u.id, u.email, 'email', l.password
FROM public.users u JOIN legacy.users l ON l.id = u.id
WHERE u.email IS NOT NULL AND l.password LIKE '$argon2id$%';

INSERT INTO public.categories (id, created_at, updated_at, deleted_at, name)
SELECT id, created_at, updated_at, deleted_at, name FROM legacy.categories;

INSERT INTO public.instructors (id, created_at, updated_at, deleted_at, user_id, status, bio, image, is_active, is_verified, balance, total_withdraw, total_withdraw_fee)
SELECT id, created_at, updated_at, deleted_at, user_id, status, bio, image, is_active, is_verified, balance, total_withdraw, total_withdraw_fee
FROM legacy.instructors;

INSERT INTO public.webinars (id, created_at, updated_at, deleted_at, title, slug, description, speakers, category_id, start_date, end_date, webinar_url, recording_url, ipfs_cid, is_active, is_premium, chain_id)
SELECT id, created_at, updated_at, deleted_at, title, slug, description, speakers, category_id, start_date, end_date, webinar_url, recording_url, nullif(ipfs_cid, ''), is_active, is_premium, chain_id
FROM legacy.webinars;

INSERT INTO public.webinar_attendances (id, created_at, updated_at, deleted_at, webinar_id, user_id, fullname, check_in, wallet_address, metadata)
SELECT id, created_at, updated_at, deleted_at, webinar_id, user_id, fullname, check_in, wallet_address, metadata
FROM legacy.webinar_attendances;

INSERT INTO public.webinar_enrolls (id, created_at, updated_at, deleted_at, user_id, webinar_id, expired_at)
SELECT id, created_at, updated_at, deleted_at, user_id, webinar_id, expired_at FROM legacy.webinar_enrolls;

INSERT INTO public.webinar_log_attendances (id, created_at, updated_at, deleted_at, user_id, attendance_at, type, webinar)
SELECT id, created_at, updated_at, deleted_at, user_id, attendance_at, type, webinar FROM legacy.webinar_log_attendances;

INSERT INTO public.webinar_batches (id, created_at, updated_at, deleted_at, instructor_id, assistant_id, name, batch, type, start_date, end_date, duration, is_active)
SELECT id, created_at, updated_at, deleted_at, instructor_id, assistant_id, name, batch, type, start_date, end_date, duration, is_active
FROM legacy.webinar_batches;

INSERT INTO public.webinar_privates (id, created_at, updated_at, deleted_at, webinar_batch_id, instructor_id, title, slug, description, category_id, start_date, end_date, webinar_url, recording_url, recording_price, recording_period, is_active, is_practice, chain_id)
SELECT id, created_at, updated_at, deleted_at, webinar_batch_id, instructor_id, title, slug, description, category_id, start_date, end_date, webinar_url, recording_url, recording_price, recording_period, is_active, is_practice, chain_id
FROM legacy.webinar_privates;

INSERT INTO public.webinar_private_plans (id, created_at, updated_at, deleted_at, webinar_batch_id, title, description, discount, base_price, selling_price, features, is_active)
SELECT id, created_at, updated_at, deleted_at, webinar_batch_id, title, description, discount, base_price, selling_price, features, is_active
FROM legacy.webinar_private_plans;

INSERT INTO public.webinar_private_members (id, created_at, updated_at, deleted_at, user_id, webinar_batch_id, webinar_private_id, certificate_url, start_date, end_date, is_alumni)
SELECT id, created_at, updated_at, deleted_at, user_id, webinar_batch_id, webinar_private_id, certificate_url, start_date, end_date, is_alumni
FROM legacy.webinar_private_members;

-- The old attendance did not name its session; the membership sometimes did.
INSERT INTO public.webinar_private_attendances (id, created_at, updated_at, deleted_at, webinar_private_member_id, webinar_private_id, is_attendance, attendance_date)
SELECT a.id, a.created_at, a.updated_at, a.deleted_at, a.webinar_private_member_id, m.webinar_private_id, a.is_attendance, a.attendance_date
FROM legacy.webinar_private_attendances a JOIN public.webinar_private_members m ON m.id = a.webinar_private_member_id;

INSERT INTO public.webinar_private_enrolls (id, created_at, updated_at, deleted_at, webinar_private_member_id, webinar_private_id, expires_at)
SELECT id, created_at, updated_at, deleted_at, webinar_private_member_id, webinar_private_id, expires_at FROM legacy.webinar_private_enrolls;

INSERT INTO public.transactions (id, created_at, updated_at, deleted_at, user_id, provider, voucher_code, voucher_nominal, uniq_code, total, payment_id, payment_method, payment_type, payment_status, payment_date, payment_url, payment_token, payment_callback)
SELECT id, created_at, updated_at, deleted_at, user_id, provider, voucher_code, voucher_nominal, uniq_code, total, payment_id, payment_method, payment_type, payment_status, payment_date, payment_url, payment_token, payment_callback
FROM legacy.transactions;

INSERT INTO public.transaction_details (id, created_at, updated_at, deleted_at, transaction_id, webinar_private_plan_id, webinar_private_id)
SELECT id, created_at, updated_at, deleted_at, transaction_id, webinar_private_plan_id, webinar_private_id FROM legacy.transaction_details;

INSERT INTO public.webinar_invoice_members (id, created_at, updated_at, deleted_at, user_id, webinar_batch, webinar_plan, transaction)
SELECT id, created_at, updated_at, deleted_at, user_id, webinar_batch, webinar_plan, transaction FROM legacy.webinar_invoice_members;

-- Report ---------------------------------------------------------------------

CREATE TEMP TABLE report (item TEXT, legacy NUMERIC, imported NUMERIC) ON COMMIT DROP;

SELECT format('INSERT INTO report SELECT %L, (SELECT count(*) FROM legacy_remote.%I), (SELECT count(*) FROM public.%I)', name, name, name)
FROM unnest(ARRAY[
  'uploads', 'users', 'categories', 'instructors', 'webinars', 'webinar_attendances', 'webinar_enrolls', 'webinar_log_attendances',
  'webinar_batches', 'webinar_privates', 'webinar_private_plans', 'webinar_private_members', 'webinar_private_attendances',
  'webinar_private_enrolls', 'transactions', 'transaction_details', 'webinar_invoice_members'
]) AS name \gexec

INSERT INTO report
SELECT 'transactions, sum of total', (SELECT coalesce(sum(total), 0) FROM legacy_remote.transactions), (SELECT coalesce(sum(total), 0) FROM public.transactions);

SELECT *, legacy = imported AS ok FROM report;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM report WHERE legacy <> imported) THEN
    RAISE EXCEPTION 'nothing was imported: a count or the sum differs, see the report above';
  END IF;
END $$;

SELECT
  count(*) FILTER (WHERE u.email IS NULL) AS users_who_cannot_sign_in_without_email,
  count(*) FILTER (WHERE u.email IS NOT NULL AND a.id IS NULL) AS users_who_need_google_or_a_password_reset
FROM public.users u LEFT JOIN authula.accounts a ON a.user_id = u.id;

SELECT
  (SELECT count(*) FROM id_map) AS ids_changed_to_version_7,
  count(*) AS unpaid_transactions_that_keep_their_id
FROM public.transactions WHERE uuid_extract_version(id) IS DISTINCT FROM 7;

-- Leave no trace of the legacy connection, its password included.
DROP SCHEMA legacy, legacy_remote CASCADE;
DROP SERVER legacy_server CASCADE;

COMMIT;
ANALYZE;
