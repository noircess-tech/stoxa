BEGIN;
CREATE TABLE "EmailChangeChallenge" (
 "id" text PRIMARY KEY, "accountId" text NOT NULL UNIQUE REFERENCES "Account"("id") ON DELETE CASCADE,
 "sessionId" text NOT NULL, "oldEmail" text NOT NULL, "newEmail" text NOT NULL,
 "verifier" text NOT NULL, "expiresAt" timestamp(3) NOT NULL, "attempts" integer NOT NULL DEFAULT 0
);
ALTER TABLE "EmailChangeChallenge" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "EmailChangeChallenge" FROM PUBLIC;
COMMIT;
