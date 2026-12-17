-- Arrangements: telling a trial apart from a paid subscription.
--
-- A trial and a paid subscription move through the same statuses: both are
-- PENDING_PAYMENT before they start and ACTIVE once they do. Without a separate
-- field, nothing downstream can answer "is this customer paying us?" -- not
-- invoicing, not reporting, and not revocation when a trial has to be withdrawn.
--
-- Defaulting to PAID is deliberate. Every subscription that exists before this
-- migration was a paid one, so the default backfills them correctly and a missed
-- write is treated as the conservative case rather than as free access.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'Arrangement') THEN
    CREATE TYPE "Arrangement" AS ENUM ('PAID', 'ENTERPRISE_TRIAL', 'COMPLIMENTARY');
  END IF;
END
$$;

ALTER TABLE "Subscription"
  ADD COLUMN IF NOT EXISTS "arrangement"           "Arrangement" NOT NULL DEFAULT 'PAID',
  -- The offering the organisation accepted. Stored rather than derived: it is a
  -- record of what was agreed, and recomputing it later would silently rewrite
  -- the terms a customer is held to.
  ADD COLUMN IF NOT EXISTS "trialOfferId"          TEXT,
  ADD COLUMN IF NOT EXISTS "trialTermsVersion"     TEXT,
  ADD COLUMN IF NOT EXISTS "trialEndsAt"           TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "trialCancelledAt"      TIMESTAMP(3),
  -- The attempt that verified the payment method before the trial began.
  ADD COLUMN IF NOT EXISTS "verificationPaymentId" TEXT;

-- A payment attempt can now exist before the subscription it belongs to.
--
-- Trial verification charges the card before a subscription is created, and a
-- rejected attempt is worth keeping for support even when no subscription was
-- ever made. Requiring a subscription forced a junk row to be invented to hold
-- the attempt, which then polluted the subscription table.
ALTER TABLE "PaymentAttempt"
  ALTER COLUMN "subscriptionId" DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS "arrangement" "Arrangement" NOT NULL DEFAULT 'PAID',
  -- The quote the customer consented to. A payment is only valid against the
  -- terms it was quoted, so the id is checked rather than trusted.
  ADD COLUMN IF NOT EXISTS "quoteId"     TEXT;
