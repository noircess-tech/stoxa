CREATE TABLE "BillingEvent" (
 "id" TEXT PRIMARY KEY, "key" TEXT NOT NULL UNIQUE,
 "organisationId" TEXT NOT NULL REFERENCES "Organisation"("id") ON DELETE CASCADE,
 "type" TEXT NOT NULL, "payload" JSONB NOT NULL,
 "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "deliveryStatus" TEXT NOT NULL DEFAULT 'PENDING',
 "deliveryAttempts" INTEGER NOT NULL DEFAULT 0,
 "nextAttemptAt" TIMESTAMP(3)
);
CREATE INDEX "BillingEvent_organisationId_at_idx" ON "BillingEvent"("organisationId","at");
CREATE INDEX "BillingEvent_deliveryStatus_nextAttemptAt_idx" ON "BillingEvent"("deliveryStatus","nextAttemptAt");
