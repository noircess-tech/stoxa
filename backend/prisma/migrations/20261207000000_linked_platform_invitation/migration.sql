BEGIN;
ALTER TABLE "PlatformRoleAssignment"
  ADD COLUMN "customerAccessPreserved" boolean NOT NULL DEFAULT false,
  ADD COLUMN "passwordHash" text;
-- Existing administrators retain the legacy password fallback until they change
-- or recover their PLATFORM password. No customer identity or relationship changes.
COMMIT;
