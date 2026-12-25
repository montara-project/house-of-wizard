CREATE TABLE "roles" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  "name" TEXT NOT NULL CHECK (length("name") <= 100)
);

-- Two live roles must not share a name; a deleted one frees it.
CREATE UNIQUE INDEX uq_roles_name ON "roles" (lower("name")) WHERE "deleted_at" IS NULL;

-- Reference data the code depends on (internal/lib/constant/role.go), so it
-- ships with the schema instead of a seeder: users.role_id defaults to one of
-- these rows. The ids are the ones the previous system used.
INSERT INTO "roles" ("id", "name") VALUES
  ('673c0385-d8d3-4f6f-8c42-f53f5a16c234', 'Super Admin'),
  ('61b9e035-9289-48e0-9b2f-7ac2f7348266', 'Admin'),
  ('2dff426e-82ae-458c-91fd-0d4123038a06', 'User'),
  ('334f369e-2ab1-434e-8f9b-f9c57c89ec87', 'Instructor');

CREATE TABLE "uploads" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  -- Object key in the bucket. URLs are signed when a row is read.
  "key_file" TEXT NOT NULL,
  "filename" TEXT NOT NULL,
  "mimetype" TEXT NOT NULL,
  "size" BIGINT NOT NULL CHECK ("size" >= 0)
);

ALTER TABLE "users" RENAME COLUMN "name" TO "fullname";
-- Imported accounts may have no email; they cannot sign in until they get one.
ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL;
ALTER TABLE "users"
  ADD COLUMN "deleted_at" TIMESTAMPTZ,
  ADD COLUMN "phone" TEXT,
  ADD COLUMN "address" TEXT,
  ADD COLUMN "wallet_address" TEXT,
  ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "is_blocked" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "role_id" UUID NOT NULL DEFAULT '2dff426e-82ae-458c-91fd-0d4123038a06' REFERENCES "roles" ("id"),
  ADD COLUMN "upload_id" UUID REFERENCES "uploads" ("id") ON DELETE SET NULL;

UPDATE "users" SET "role_id" = '673c0385-d8d3-4f6f-8c42-f53f5a16c234' WHERE "role" = 'super_user';
ALTER TABLE "users" DROP COLUMN "role";

CREATE INDEX idx_users_role_id ON "users" ("role_id");
CREATE INDEX idx_users_upload_id ON "users" ("upload_id");
