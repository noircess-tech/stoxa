BEGIN;
ALTER TABLE "PaymentAttempt" ADD COLUMN "agreedRecurringMinor" INTEGER CHECK ("agreedRecurringMinor">0);
CREATE TABLE "BillingInvoice" (
 "id" TEXT PRIMARY KEY, "key" TEXT NOT NULL UNIQUE,
 "organisationId" TEXT NOT NULL REFERENCES "Organisation"("id"),
 "subscriptionId" TEXT NOT NULL REFERENCES "Subscription"("id"),
 "purpose" TEXT NOT NULL CHECK ("purpose" IN ('RENEWAL','TRIAL_CONVERSION')),
 "status" TEXT NOT NULL DEFAULT 'OPEN' CHECK ("status" IN ('OPEN','PAID','VOID')),
 "amountMinor" INTEGER NOT NULL CHECK ("amountMinor">0),
 "currency" TEXT NOT NULL DEFAULT 'KES' CHECK ("currency"='KES'),
 "periodStart" TIMESTAMP(3) NOT NULL, "periodEnd" TIMESTAMP(3) NOT NULL,
 "dueAt" TIMESTAMP(3) NOT NULL, "paidAt" TIMESTAMP(3),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "BillingInvoice_organisationId_createdAt_idx" ON "BillingInvoice"("organisationId","createdAt");
CREATE INDEX "BillingInvoice_status_dueAt_idx" ON "BillingInvoice"("status","dueAt");
CREATE TABLE "BillingCollection" (
 "id" TEXT PRIMARY KEY,
 "invoiceId" TEXT NOT NULL REFERENCES "BillingInvoice"("id"),
 "automatic" BOOLEAN NOT NULL DEFAULT false,
 "organisationId" TEXT NOT NULL REFERENCES "Organisation"("id"),
 "key" TEXT NOT NULL UNIQUE, "method" TEXT NOT NULL CHECK ("method" IN ('CARD','MPESA','MPESA_TILL','PESALINK')),
 "reference" TEXT NOT NULL UNIQUE, "status" TEXT NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PENDING','FAILED','PAID')),
 "material" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "settledAt" TIMESTAMP(3)
);
CREATE INDEX "BillingCollection_invoiceId_createdAt_idx" ON "BillingCollection"("invoiceId","createdAt");
CREATE UNIQUE INDEX "BillingCollection_invoice_pending_key" ON "BillingCollection"("invoiceId") WHERE "status"='PENDING';
CREATE TABLE "BillingAuthorization" (
 "organisationId" TEXT PRIMARY KEY REFERENCES "Organisation"("id"),
 "encryptedCode" TEXT NOT NULL, "email" TEXT NOT NULL,
 "sourcePaymentId" TEXT NOT NULL REFERENCES "PaymentAttempt"("id"),
 "termsVersion" TEXT NOT NULL, "consentedAt" TIMESTAMP(3) NOT NULL,
 "revokedAt" TIMESTAMP(3), "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "ComplimentaryGrant" (
 "organisationId" TEXT PRIMARY KEY REFERENCES "Organisation"("id"),
 "approvedByAccountId" TEXT NOT NULL REFERENCES "Account"("id"),
 "reason" TEXT NOT NULL, "planId" TEXT NOT NULL REFERENCES "SubscriptionPlan"("id"),
 "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "expiresAt" TIMESTAMP(3) NOT NULL, "revokedAt" TIMESTAMP(3)
);
ALTER TABLE "BillingEvent" ADD COLUMN "leaseUntil" TIMESTAMP(3);
-- Financial and authorization data are backend-only; expose no public REST policies.
ALTER TABLE "BillingInvoice" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BillingCollection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BillingAuthorization" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ComplimentaryGrant" ENABLE ROW LEVEL SECURITY;
CREATE TABLE "PosRegister" (
 "id" TEXT PRIMARY KEY, "organisationId" TEXT NOT NULL REFERENCES "Organisation"("id"),
 "name" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "PosRegister_organisationId_idx" ON "PosRegister"("organisationId");
ALTER TABLE "PosRegister" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "BillingEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SubscriptionConfiguration" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SubscriptionAction" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RateLimitBucket" ENABLE ROW LEVEL SECURITY;
COMMIT;
