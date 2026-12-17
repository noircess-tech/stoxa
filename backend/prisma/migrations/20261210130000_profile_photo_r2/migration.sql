BEGIN;
ALTER TABLE "AccountProfilePhoto" ALTER COLUMN "image" DROP NOT NULL, ADD COLUMN "objectKey" text;
ALTER TABLE "PlatformRoleAssignment" ADD COLUMN "photoObjectKey" text;
ALTER TABLE "AccountProfilePhoto" ADD CONSTRAINT "profile_photo_source" CHECK ("image" IS NOT NULL OR "objectKey" IS NOT NULL);
COMMIT;
