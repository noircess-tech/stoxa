BEGIN;
LOCK TABLE "PlatformRoleAssignment", "AuditEvent" IN ACCESS EXCLUSIVE MODE;
CREATE TABLE "LegacyAdminIdentifier" (
 "legacyId" text PRIMARY KEY,
 "adminId" text NOT NULL UNIQUE
);
ALTER TABLE "LegacyAdminIdentifier" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "LegacyAdminIdentifier" FROM PUBLIC;
INSERT INTO "LegacyAdminIdentifier" ("legacyId","adminId")
 SELECT "adminId", stoxa_random_identifier('ADM') FROM "PlatformRoleAssignment"
 WHERE "adminId" !~ '^ADM-[A-Z0-9]{8}$';
ALTER TABLE "PlatformRoleAssignment" DISABLE TRIGGER immutable_admin_id;
UPDATE "PlatformRoleAssignment" a SET "adminId" = m."adminId"
 FROM "LegacyAdminIdentifier" m WHERE a."adminId" = m."legacyId";
ALTER TABLE "PlatformRoleAssignment" ENABLE TRIGGER immutable_admin_id;
-- Historical audit values remain unchanged; the mapping preserves their meaning.
COMMIT;
