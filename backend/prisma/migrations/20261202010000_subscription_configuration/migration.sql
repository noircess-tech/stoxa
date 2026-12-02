ALTER TABLE "Subscription" ADD COLUMN "configurationVersion" TEXT;
ALTER TABLE "Subscription" ADD COLUMN "effectiveEntitlements" JSONB;
ALTER TABLE "Subscription" ADD COLUMN "recurringAmountMinor" INTEGER;
ALTER TABLE "PaymentAttempt" ADD COLUMN "configurationQuoteId" TEXT;
ALTER TABLE "PaymentAttempt" ADD COLUMN "configurationSnapshot" JSONB;
ALTER TABLE "PaymentAttempt" ADD COLUMN "consent" JSONB;
CREATE TABLE "SubscriptionConfiguration" (
  "organisationId" TEXT PRIMARY KEY REFERENCES "Organisation"("id") ON DELETE CASCADE,
  "stage" TEXT NOT NULL DEFAULT 'CONFIGURATION' CHECK ("stage" IN ('CONFIGURATION','REVIEW','PAYMENT')),
  "draft" JSONB NOT NULL,
  "quote" JSONB,
  "acceptedAt" TIMESTAMP(3),
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE "Subscription" ADD COLUMN "renewalCancelledAt" TIMESTAMP(3);
CREATE TABLE "SubscriptionAction" (
  "id" TEXT PRIMARY KEY,
  "organisationId" TEXT NOT NULL REFERENCES "Organisation"("id"),
  "accountId" TEXT NOT NULL REFERENCES "Account"("id"),
  "action" TEXT NOT NULL,
  "idempotencyKey" TEXT NOT NULL,
  "response" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "SubscriptionAction_organisationId_idempotencyKey_key" ON "SubscriptionAction"("organisationId", "idempotencyKey");

ALTER TABLE "Subscription" ADD COLUMN "activationPaymentId" TEXT;
