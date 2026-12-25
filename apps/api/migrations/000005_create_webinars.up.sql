CREATE TABLE "instructors" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  "user_id" UUID NOT NULL REFERENCES "users" ("id"),
  "status" TEXT NOT NULL CHECK ("status" IN ('LECTURER', 'ASSISTANT')),
  "bio" TEXT NOT NULL DEFAULT '',
  "image" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "is_verified" BOOLEAN NOT NULL DEFAULT false,
  -- Money is whole rupiah everywhere: Midtrans takes no fractions for IDR.
  "balance" BIGINT NOT NULL DEFAULT 0,
  "total_withdraw" BIGINT NOT NULL DEFAULT 0,
  "total_withdraw_fee" BIGINT NOT NULL DEFAULT 0
);
CREATE INDEX idx_instructors_user_id ON "instructors" ("user_id");

CREATE TABLE "webinars" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "speakers" TEXT NOT NULL,
  "category_id" UUID NOT NULL REFERENCES "categories" ("id"),
  "start_date" TIMESTAMPTZ NOT NULL,
  "end_date" TIMESTAMPTZ NOT NULL,
  "webinar_url" TEXT,
  "recording_url" TEXT,
  "ipfs_cid" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT false,
  "is_premium" BOOLEAN NOT NULL DEFAULT false,
  "chain_id" TEXT NOT NULL DEFAULT '11155111'
);
CREATE UNIQUE INDEX uq_webinars_slug ON "webinars" ("slug") WHERE "deleted_at" IS NULL;
CREATE INDEX idx_webinars_category_id ON "webinars" ("category_id");
-- Default order of the public list, and the day range of live/latest.
CREATE INDEX idx_webinars_start_date ON "webinars" ("start_date" DESC) WHERE "deleted_at" IS NULL;

CREATE TABLE "webinar_attendances" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  "webinar_id" UUID NOT NULL REFERENCES "webinars" ("id"),
  "user_id" UUID REFERENCES "users" ("id"),
  "fullname" TEXT NOT NULL,
  "check_in" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "wallet_address" TEXT,
  "metadata" JSONB NOT NULL DEFAULT '{}'
);
-- Serves the participant count, "did this user attend" and the FK.
CREATE INDEX idx_webinar_attendances_webinar_id_user_id ON "webinar_attendances" ("webinar_id", "user_id");
CREATE INDEX idx_webinar_attendances_user_id ON "webinar_attendances" ("user_id");

CREATE TABLE "webinar_enrolls" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  "user_id" UUID NOT NULL REFERENCES "users" ("id"),
  "webinar_id" UUID NOT NULL REFERENCES "webinars" ("id"),
  "expired_at" TIMESTAMPTZ
);
CREATE INDEX idx_webinar_enrolls_user_id ON "webinar_enrolls" ("user_id");
CREATE INDEX idx_webinar_enrolls_webinar_id ON "webinar_enrolls" ("webinar_id");

-- History shown on the profile page. "webinar" is a snapshot, so the entry
-- survives edits and deletion of the webinar itself.
CREATE TABLE "webinar_log_attendances" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  "user_id" UUID NOT NULL REFERENCES "users" ("id"),
  "attendance_at" TIMESTAMPTZ NOT NULL,
  "type" TEXT NOT NULL CHECK ("type" IN ('MINI_COURSE', 'PRIVATE')),
  "webinar" JSONB NOT NULL
);
CREATE INDEX idx_webinar_log_attendances_user_id ON "webinar_log_attendances" ("user_id", "attendance_at");
