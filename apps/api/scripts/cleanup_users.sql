-- Removes the @mail.com test users, makes info@house-of-wizard.xyz a super
-- user and renames the "Super Admin" role to "Super User".
--
--   psql "$DB_DSN" -v ON_ERROR_STOP=1 -f scripts/cleanup_users.sql
--
-- One transaction, safe to run again. The deletion is permanent: back up first.
-- A user who still owns data (transactions, enrolments, ...) makes the foreign
-- keys refuse the delete, and then nothing changes.

BEGIN;

-- The code finds built-in roles by id (internal/lib/constant/role.go), so only
-- the label changes. User, Instructor and Admin stay as they are.
UPDATE public.roles
SET name = 'Super User', updated_at = now()
WHERE id = '673c0385-d8d3-4f6f-8c42-f53f5a16c234' AND name <> 'Super User';

-- Before the delete, so a missing account cannot leave the system without a
-- super user.
DO $$
BEGIN
  UPDATE public.users u
  SET role_id = '673c0385-d8d3-4f6f-8c42-f53f5a16c234', updated_at = now()
  FROM authula.users a
  WHERE a.id = u.id AND u.email = 'info@house-of-wizard.xyz' AND u.deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'info@house-of-wizard.xyz does not exist, nothing was changed';
  END IF;
END $$;

DELETE FROM public.users WHERE email ILIKE '%@mail.com%' RETURNING id, email;

-- Cascades to authula.accounts, sessions, refresh_tokens and verifications.
DELETE FROM authula.users WHERE email ILIKE '%@mail.com%' RETURNING id, email;

COMMIT;

SELECT r.name AS role, count(u.id) AS users
FROM public.roles r
LEFT JOIN public.users u ON u.role_id = r.id
GROUP BY r.id, r.name
ORDER BY r.name;
