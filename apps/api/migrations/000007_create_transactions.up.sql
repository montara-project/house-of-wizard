CREATE TABLE "transactions" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  "user_id" UUID NOT NULL REFERENCES "users" ("id"),
  "provider" TEXT NOT NULL,
  "voucher_code" TEXT,
  "voucher_nominal" BIGINT NOT NULL DEFAULT 0 CHECK ("voucher_nominal" >= 0),
  "uniq_code" INTEGER NOT NULL DEFAULT 0,
  -- What the customer pays, unique code included.
  "total" BIGINT NOT NULL CHECK ("total" >= 0),
  "payment_id" TEXT,
  "payment_method" TEXT,
  "payment_type" TEXT,
  "payment_status" TEXT NOT NULL DEFAULT 'pending'
    CHECK ("payment_status" IN ('pending', 'success', 'settlement', 'paid', 'failed', 'canceled')),
  "payment_date" TIMESTAMPTZ,
  "payment_url" TEXT,
  "payment_token" TEXT,
  "payment_callback" JSONB
);
CREATE INDEX idx_transactions_user_id ON "transactions" ("user_id", "created_at");

CREATE TABLE "transaction_details" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  "transaction_id" UUID NOT NULL REFERENCES "transactions" ("id") ON DELETE CASCADE,
  "webinar_private_plan_id" UUID REFERENCES "webinar_private_plans" ("id"),
  "webinar_private_id" UUID REFERENCES "webinar_privates" ("id")
);
CREATE INDEX idx_transaction_details_transaction_id ON "transaction_details" ("transaction_id");
CREATE INDEX idx_transaction_details_webinar_private_plan_id ON "transaction_details" ("webinar_private_plan_id");
CREATE INDEX idx_transaction_details_webinar_private_id ON "transaction_details" ("webinar_private_id");

-- Invoice as it was when the payment settled: the three snapshots do not
-- follow later edits of the batch, the plan or the transaction.
CREATE TABLE "webinar_invoice_members" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  "user_id" UUID NOT NULL REFERENCES "users" ("id"),
  "webinar_batch" JSONB NOT NULL,
  "webinar_plan" JSONB NOT NULL,
  "transaction" JSONB NOT NULL
);
CREATE INDEX idx_webinar_invoice_members_user_id ON "webinar_invoice_members" ("user_id");
