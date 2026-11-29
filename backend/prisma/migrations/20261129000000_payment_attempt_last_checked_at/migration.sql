-- Records when the provider was last asked about a payment attempt.
--
-- The status page polls every few seconds. Each poll reconciles with the
-- provider, so one attempt generated hundreds of API calls over its lifetime
-- and would eventually earn a rate limit that breaks the page for everyone.
-- The timestamp lets a poll be answered from our own row.

ALTER TABLE "PaymentAttempt"
  ADD COLUMN IF NOT EXISTS "lastCheckedAt" TIMESTAMP(3);
