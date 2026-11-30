CREATE TABLE "admin_sessions" (
  "id" UUID NOT NULL,
  "admin_user_id" UUID NOT NULL,
  "expires_at" TIMESTAMPTZ NOT NULL,
  "revoked_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admin_sessions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "admin_sessions_admin_user_id_expires_at_revoked_at_idx"
  ON "admin_sessions"("admin_user_id", "expires_at", "revoked_at");
ALTER TABLE "admin_sessions"
  ADD CONSTRAINT "admin_sessions_admin_user_id_fkey"
  FOREIGN KEY ("admin_user_id") REFERENCES "admin_users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
