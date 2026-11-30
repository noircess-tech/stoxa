-- Two states the trial needed and did not have.
--
-- TRIAL_PENDING separates "this customer has asked for a trial" from "this
-- customer is on a trial". They were the same value before, and the consequence
-- was immediate: choosing the trial wrote ENTERPRISE_TRIAL, the eligibility
-- check read ENTERPRISE_TRIAL as "already used", and the first press of Start
-- Free Trial permanently disabled it. A customer could take the trial once,
-- never, or both -- depending on which screen asked first.
--
-- ACTIVE_TRIAL is the state a granted trial lives in. The client already renders
-- it (subscriptionLifecycle.js, BillingDetails.jsx, workspace.service.js) and
-- the server had no way to produce it, so a trial that was paid for had nothing
-- to be activated into.
--
-- Both are added, never reordered: enum values are compared by name, and an
-- existing row must keep the meaning it was written with.
--
-- ============================================================================
-- RUN THIS AS TWO SCRIPTS, IN THIS ORDER.
--
-- Everything below the SECOND banner is one transaction, and Postgres refuses to
-- use an enum value in the same transaction that added it ("unsafe use of new
-- value of enum type"). The repair statement writes 'TRIAL_PENDING', so it
-- cannot share a transaction with the ALTER TYPE that creates it. Sent as one
-- block, this fails with 55P04 and rolls back -- correctly, having done nothing.
-- ============================================================================


-- ██████████████  SCRIPT 1 OF 2  ██████████████
-- Adds the two enum values. Run on its own, then run script 2.

ALTER TYPE "Arrangement" ADD VALUE IF NOT EXISTS 'TRIAL_PENDING';

ALTER TYPE "SubscriptionStatus" ADD VALUE IF NOT EXISTS 'ACTIVE_TRIAL';


-- ██████████████  SCRIPT 2 OF 2  ██████████████
-- Run after script 1 has committed. Safe to re-run.

-- Rows already stuck in the broken state.
--
-- Any subscription marked ENTERPRISE_TRIAL with no trialEndsAt never had a
-- verified start: the period is only set when a trial is granted. Those rows are
-- selections mistaken for grants, and they are what makes a tester see "already
-- used its Enterprise trial" without ever having reached a card form.
--
-- Scoped to PENDING_PAYMENT on purpose. A row that is ACTIVE, SUSPENDED or
-- EXPIRED with ENTERPRISE_TRIAL is a real customer, and rewriting its
-- arrangement would quietly turn a running trial into a pending one.
UPDATE "Subscription"
   SET "arrangement" = 'TRIAL_PENDING'
 WHERE "arrangement" = 'ENTERPRISE_TRIAL'
   AND "trialEndsAt" IS NULL
   AND "status" = 'PENDING_PAYMENT';

-- One active trial per organisation.
--
-- Enforced here as well as in the service because the service only sees the row
-- it is asked about, and a second grant is a billing incident rather than a UI
-- bug. IF NOT EXISTS keeps this re-runnable.
CREATE UNIQUE INDEX IF NOT EXISTS "Subscription_organisationId_active_trial_key"
    ON "Subscription" ("organisationId")
 WHERE "arrangement" = 'ENTERPRISE_TRIAL' AND "status" = 'ACTIVE_TRIAL';
