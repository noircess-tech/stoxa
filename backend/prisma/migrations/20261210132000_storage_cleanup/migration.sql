BEGIN;
CREATE TABLE "StorageCleanupJob" ("objectKey" text PRIMARY KEY,"accountId" text NOT NULL,"category" text NOT NULL,"attempts" integer NOT NULL DEFAULT 0,"nextAttemptAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX "StorageCleanupJob_nextAttemptAt_idx" ON "StorageCleanupJob"("nextAttemptAt");
ALTER TABLE "StorageCleanupJob" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "StorageCleanupJob" FROM PUBLIC;
DO $$ DECLARE r text; BEGIN FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=r) THEN EXECUTE format('REVOKE ALL ON "StorageCleanupJob" FROM %I',r); END IF; END LOOP; END $$;
COMMIT;
