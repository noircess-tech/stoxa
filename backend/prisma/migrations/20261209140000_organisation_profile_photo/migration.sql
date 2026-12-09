-- Keep binary photo data out of normal account and session queries.
CREATE TABLE "AccountProfilePhoto" (
  "accountId" TEXT NOT NULL,
  "image" BYTEA NOT NULL,
  CONSTRAINT "AccountProfilePhoto_pkey" PRIMARY KEY ("accountId"),
  CONSTRAINT "AccountProfilePhoto_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
