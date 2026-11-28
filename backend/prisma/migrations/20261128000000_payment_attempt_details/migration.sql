-- Extends the payment attempt record so a checkout can be resumed.
--
-- The checkout status page has to re-render what the customer was quoted,
-- including bank transfer instructions and the card access code. Re-initialising
-- a Paystack transaction to recover that material is how duplicate charges
-- happen, so it is stored on the attempt instead.

-- New methods the checkout offers. Added at the end so existing values keep
-- their position.
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'MPESA_TILL';
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'PESALINK';

-- A payment that timed out is not the same as one that failed: the customer can
-- retry an expired attempt, and the status page has to say which happened.
ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'EXPIRED';

-- AlterTable
ALTER TABLE "PaymentAttempt" ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "phoneNumber" TEXT,
ADD COLUMN IF NOT EXISTS "tillNumber" TEXT,
ADD COLUMN IF NOT EXISTS "accessCode" TEXT,
ADD COLUMN IF NOT EXISTS "checkoutUrl" TEXT,
ADD COLUMN IF NOT EXISTS "bankName" TEXT,
ADD COLUMN IF NOT EXISTS "bankAccountName" TEXT,
ADD COLUMN IF NOT EXISTS "bankAccountNumber" TEXT,
ADD COLUMN IF NOT EXISTS "bankNarration" TEXT,
ADD COLUMN IF NOT EXISTS "failureReason" TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PaymentAttempt_subscriptionId_status_idx" ON "PaymentAttempt"("subscriptionId", "status");
