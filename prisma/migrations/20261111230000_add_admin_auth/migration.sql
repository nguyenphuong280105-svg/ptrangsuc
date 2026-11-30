CREATE TYPE "AdminRole" AS ENUM ('super_admin', 'admin', 'staff');

CREATE TABLE "admin_users" (
  "id" UUID NOT NULL,
  "email" VARCHAR(255) NOT NULL,
  "username" VARCHAR(64) NOT NULL,
  "password_hash" VARCHAR(255) NOT NULL,
  "full_name" VARCHAR(255) NOT NULL,
  "role" "AdminRole" NOT NULL DEFAULT 'admin',
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "failed_login_attempts" INTEGER NOT NULL DEFAULT 0,
  "locked_until" TIMESTAMPTZ,
  "last_login_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL,
  CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "admin_login_attempts" (
  "id" UUID NOT NULL,
  "admin_user_id" UUID,
  "identifier" VARCHAR(255) NOT NULL,
  "ip_address" VARCHAR(64) NOT NULL,
  "success" BOOLEAN NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admin_login_attempts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");
CREATE UNIQUE INDEX "admin_users_username_key" ON "admin_users"("username");
CREATE INDEX "admin_login_attempts_ip_address_success_created_at_idx"
  ON "admin_login_attempts"("ip_address", "success", "created_at");
CREATE INDEX "admin_login_attempts_admin_user_id_success_created_at_idx"
  ON "admin_login_attempts"("admin_user_id", "success", "created_at");
ALTER TABLE "admin_login_attempts"
  ADD CONSTRAINT "admin_login_attempts_admin_user_id_fkey"
  FOREIGN KEY ("admin_user_id") REFERENCES "admin_users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
