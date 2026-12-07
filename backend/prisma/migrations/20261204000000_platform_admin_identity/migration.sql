ALTER TYPE "PlatformRole" ADD VALUE IF NOT EXISTS 'ORGANISATION_ADMIN';
BEGIN;
ALTER TABLE "PlatformRoleAssignment"
  ADD COLUMN "setupStartedAt" timestamp(3),
  ADD COLUMN "adminId" text NOT NULL DEFAULT stoxa_uuid_v7(),
  ADD COLUMN "jobTitle" text,
  ADD COLUMN "profilePhotoUrl" text;
CREATE UNIQUE INDEX "PlatformRoleAssignment_adminId_key" ON "PlatformRoleAssignment"("adminId");
ALTER TABLE "AuditEvent" ADD COLUMN "details" jsonb, ADD COLUMN "actorAdminId" text, ADD COLUMN "targetAdminId" text;
CREATE INDEX "AuditEvent_actorAdminId_createdAt_idx" ON "AuditEvent"("actorAdminId","createdAt");
-- An Admin ID is a separate opaque public identifier, never an ACC ID or a UI fixture.
CREATE FUNCTION stoxa_immutable_admin_id() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."adminId" IS DISTINCT FROM OLD."adminId" THEN RAISE EXCEPTION 'Admin identifiers are immutable'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER immutable_admin_id BEFORE UPDATE ON "PlatformRoleAssignment" FOR EACH ROW EXECUTE FUNCTION stoxa_immutable_admin_id();
REVOKE EXECUTE ON FUNCTION stoxa_immutable_admin_id() FROM PUBLIC;
COMMIT;
BEGIN;
ALTER TABLE "PlatformRoleAssignment" ADD COLUMN "photo" bytea, ADD COLUMN "photoType" text;
CREATE TABLE "PlatformChallenge" (
 "id" text PRIMARY KEY DEFAULT stoxa_uuid_v7(),
 "accountId" text REFERENCES "Account"("id") ON DELETE CASCADE,
 "purpose" text NOT NULL CHECK ("purpose" IN ('INVITATION','RECOVERY')),
 "role" "PlatformRole", "email" text NOT NULL,
 "tokenHash" text UNIQUE NOT NULL, "codeHash" text NOT NULL,
 "grantHash" text UNIQUE, "expiresAt" timestamp(3) NOT NULL,
 "grantExpiresAt" timestamp(3), "verifiedAt" timestamp(3), "consumedAt" timestamp(3),
 "attempts" integer NOT NULL DEFAULT 0, "sentAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "PlatformChallenge_accountId_purpose_idx" ON "PlatformChallenge"("accountId","purpose");
ALTER TABLE "PlatformChallenge" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PlatformRoleAssignment" ENABLE ROW LEVEL SECURITY;
DO $$ DECLARE api_role text; BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON "PlatformChallenge", "PlatformRoleAssignment" FROM %I', api_role);
    END IF;
  END LOOP;
END $$;
REVOKE ALL ON "PlatformChallenge" FROM PUBLIC;
COMMIT;
