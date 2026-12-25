ALTER TABLE "users" ADD COLUMN "role" VARCHAR NOT NULL DEFAULT 'user';
UPDATE "users" SET "role" = 'super_user' WHERE "role_id" = '673c0385-d8d3-4f6f-8c42-f53f5a16c234';

ALTER TABLE "users"
  DROP COLUMN "upload_id",
  DROP COLUMN "role_id",
  DROP COLUMN "is_blocked",
  DROP COLUMN "is_active",
  DROP COLUMN "wallet_address",
  DROP COLUMN "address",
  DROP COLUMN "phone",
  DROP COLUMN "deleted_at";

UPDATE "users" SET "email" = '' WHERE "email" IS NULL;
ALTER TABLE "users" ALTER COLUMN "email" SET NOT NULL;
ALTER TABLE "users" RENAME COLUMN "fullname" TO "name";

DROP TABLE "uploads";
DROP TABLE "roles";
