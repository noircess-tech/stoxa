BEGIN;
-- The original profile photo table predates the R2 migration. Prevent
-- direct API-role access to the retained image bytes and identifier mapping.
ALTER TABLE "AccountProfilePhoto" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LegacyAdminIdentifier" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EmailChangeChallenge" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "AccountProfilePhoto","LegacyAdminIdentifier","EmailChangeChallenge" FROM PUBLIC;
DO $$ DECLARE r text; BEGIN
 FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
   IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=r) THEN
     EXECUTE format('REVOKE ALL ON "AccountProfilePhoto","LegacyAdminIdentifier","EmailChangeChallenge" FROM %I',r);
   END IF;
 END LOOP;
END $$;
COMMIT;
