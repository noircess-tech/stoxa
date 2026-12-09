BEGIN;

CREATE TYPE "SessionAccessMode" AS ENUM ('STANDARD', 'ADMIN_PREVIEW');
CREATE TYPE "OrganisationEnvironment" AS ENUM ('PRODUCTION', 'SANDBOX');

ALTER TABLE "Session"
  ADD COLUMN "accessMode" "SessionAccessMode" NOT NULL DEFAULT 'STANDARD',
  ADD COLUMN "organisationId" text REFERENCES "Organisation"("id") ON DELETE SET NULL;

CREATE INDEX "Session_organisationId_idx" ON "Session"("organisationId");

ALTER TABLE "PlatformRoleAssignment"
  ADD COLUMN "grantedPermissions" text[] NOT NULL DEFAULT ARRAY[]::text[],
  ADD COLUMN "revokedPermissions" text[] NOT NULL DEFAULT ARRAY[]::text[];

ALTER TABLE "Organisation"
  ADD COLUMN "environment" "OrganisationEnvironment" NOT NULL DEFAULT 'PRODUCTION',
  ADD COLUMN "isInternal" boolean NOT NULL DEFAULT false,
  ADD COLUMN "systemKey" text,
  ADD COLUMN "billingExempt" boolean NOT NULL DEFAULT false,
  ADD COLUMN "subscriptionExempt" boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX "Organisation_systemKey_key" ON "Organisation"("systemKey");

COMMIT;
