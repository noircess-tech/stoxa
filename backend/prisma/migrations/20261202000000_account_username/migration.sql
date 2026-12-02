-- Legacy accounts stay nullable; never invent or silently reserve a username.
ALTER TABLE "Account" ADD COLUMN "username" TEXT;
ALTER TABLE "Account" ADD CONSTRAINT "Account_username_format_check"
  CHECK ("username" IS NULL OR ("username" = lower("username") AND "username" ~ '^[a-z0-9][a-z0-9._-]{2,29}$'));
CREATE UNIQUE INDEX "Account_username_key" ON "Account"("username");
