CREATE TABLE "webinar_batches" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  "instructor_id" UUID NOT NULL REFERENCES "instructors" ("id"),
  "assistant_id" UUID REFERENCES "instructors" ("id"),
  "name" TEXT NOT NULL,
  "batch" INTEGER NOT NULL,
  "type" TEXT NOT NULL CHECK ("type" IN ('PRIVATE', 'EXPRESS', 'EXCLUSIVE', 'REGULAR')),
  "start_date" TIMESTAMPTZ NOT NULL,
  "end_date" TIMESTAMPTZ NOT NULL,
  "duration" TEXT NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX idx_webinar_batches_instructor_id ON "webinar_batches" ("instructor_id");
CREATE INDEX idx_webinar_batches_assistant_id ON "webinar_batches" ("assistant_id");

CREATE TABLE "webinar_privates" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  "webinar_batch_id" UUID NOT NULL REFERENCES "webinar_batches" ("id"),
  "instructor_id" UUID NOT NULL REFERENCES "instructors" ("id"),
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "category_id" UUID NOT NULL REFERENCES "categories" ("id"),
  "start_date" TIMESTAMPTZ NOT NULL,
  "end_date" TIMESTAMPTZ NOT NULL,
  "webinar_url" TEXT,
  "recording_url" TEXT,
  "recording_price" BIGINT NOT NULL DEFAULT 0 CHECK ("recording_price" >= 0),
  "recording_period" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT false,
  "is_practice" BOOLEAN NOT NULL DEFAULT false,
  "chain_id" TEXT NOT NULL DEFAULT '11155111'
);
CREATE UNIQUE INDEX uq_webinar_privates_slug ON "webinar_privates" ("slug") WHERE "deleted_at" IS NULL;
CREATE INDEX idx_webinar_privates_webinar_batch_id ON "webinar_privates" ("webinar_batch_id", "start_date");
CREATE INDEX idx_webinar_privates_instructor_id ON "webinar_privates" ("instructor_id");
CREATE INDEX idx_webinar_privates_category_id ON "webinar_privates" ("category_id");

CREATE TABLE "webinar_private_plans" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  "webinar_batch_id" UUID NOT NULL REFERENCES "webinar_batches" ("id"),
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "discount" BIGINT NOT NULL DEFAULT 0 CHECK ("discount" >= 0),
  "base_price" BIGINT NOT NULL CHECK ("base_price" >= 0),
  "selling_price" BIGINT NOT NULL CHECK ("selling_price" >= 0),
  "features" JSONB NOT NULL DEFAULT '[]',
  "is_active" BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX idx_webinar_private_plans_webinar_batch_id ON "webinar_private_plans" ("webinar_batch_id");

CREATE TABLE "webinar_private_members" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  "user_id" UUID NOT NULL REFERENCES "users" ("id"),
  "webinar_batch_id" UUID NOT NULL REFERENCES "webinar_batches" ("id"),
  "webinar_private_id" UUID REFERENCES "webinar_privates" ("id"),
  "certificate_url" TEXT,
  "start_date" TIMESTAMPTZ NOT NULL,
  "end_date" TIMESTAMPTZ,
  "is_alumni" BOOLEAN NOT NULL DEFAULT false
);
-- One live membership per user and batch: a payment notification delivered
-- twice relies on this to grant the membership once.
CREATE UNIQUE INDEX uq_webinar_private_members_user_batch ON "webinar_private_members" ("user_id", "webinar_batch_id") WHERE "deleted_at" IS NULL;
CREATE INDEX idx_webinar_private_members_user_id ON "webinar_private_members" ("user_id");
CREATE INDEX idx_webinar_private_members_webinar_batch_id ON "webinar_private_members" ("webinar_batch_id");
CREATE INDEX idx_webinar_private_members_webinar_private_id ON "webinar_private_members" ("webinar_private_id");

CREATE TABLE "webinar_private_attendances" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  "webinar_private_member_id" UUID NOT NULL REFERENCES "webinar_private_members" ("id"),
  -- The attended session. NULL only on imported rows, which never recorded it.
  "webinar_private_id" UUID REFERENCES "webinar_privates" ("id"),
  "is_attendance" BOOLEAN NOT NULL DEFAULT false,
  "attendance_date" TIMESTAMPTZ NOT NULL
);
CREATE UNIQUE INDEX uq_webinar_private_attendances_member_webinar ON "webinar_private_attendances" ("webinar_private_member_id", "webinar_private_id") WHERE "deleted_at" IS NULL;
CREATE INDEX idx_webinar_private_attendances_member_id ON "webinar_private_attendances" ("webinar_private_member_id");
CREATE INDEX idx_webinar_private_attendances_webinar_private_id ON "webinar_private_attendances" ("webinar_private_id");

CREATE TABLE "webinar_private_enrolls" (
  "id" UUID PRIMARY KEY DEFAULT uuidv7(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMPTZ,
  "webinar_private_member_id" UUID NOT NULL REFERENCES "webinar_private_members" ("id"),
  "webinar_private_id" UUID NOT NULL REFERENCES "webinar_privates" ("id"),
  "expires_at" TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_webinar_private_enrolls_member_id ON "webinar_private_enrolls" ("webinar_private_member_id");
CREATE INDEX idx_webinar_private_enrolls_webinar_private_id ON "webinar_private_enrolls" ("webinar_private_id");
