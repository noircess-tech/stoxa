BEGIN;
CREATE TABLE "DocumentAttachment" (
  "id" TEXT PRIMARY KEY DEFAULT stoxa_uuid_v7(), "organisationId" TEXT NOT NULL REFERENCES "Organisation"("id") ON DELETE RESTRICT,
  "moduleCode" TEXT NOT NULL, "actorAccountId" TEXT NOT NULL, "operationId" TEXT NOT NULL, "replacedId" TEXT,
  "objectKey" TEXT NOT NULL UNIQUE, "name" TEXT NOT NULL, "type" TEXT NOT NULL, "category" TEXT NOT NULL,
  "size" INTEGER NOT NULL CHECK ("size" BETWEEN 1 AND 2097152), "checksum" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "deletedAt" TIMESTAMP(3),
  CONSTRAINT "DocumentAttachment_scope_operation_key" UNIQUE ("organisationId","moduleCode","actorAccountId","operationId")
);
CREATE INDEX "DocumentAttachment_organisationId_moduleCode_deletedAt_idx" ON "DocumentAttachment"("organisationId","moduleCode","deletedAt");
CREATE TABLE "DocumentCleanupJob" ("objectKey" TEXT PRIMARY KEY,"tenantId" TEXT NOT NULL,"moduleCode" TEXT NOT NULL,"attempts" INTEGER NOT NULL DEFAULT 0,"nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX "DocumentCleanupJob_nextAttemptAt_idx" ON "DocumentCleanupJob"("nextAttemptAt");
ALTER TABLE "DocumentAttachment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DocumentCleanupJob" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "DocumentAttachment","DocumentCleanupJob" FROM PUBLIC;
DO $$ DECLARE r text; BEGIN FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=r) THEN EXECUTE format('REVOKE ALL ON "DocumentAttachment","DocumentCleanupJob" FROM %I',r); END IF; END LOOP; END $$;
COMMIT;
