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

ALTER TYPE "Arrangement" ADD VALUE IF NOT EXISTS 'TRIAL_PENDING';

ALTER TYPE "SubscriptionStatus" ADD VALUE IF NOT EXISTS 'ACTIVE_TRIAL';

-- Rows already stuck in the broken state.
--
-- Any subscription marked ENTERPRISE_TRIAL with no trialEndsAt never had a
-- verified start: the period is only set when a trial is granted. Those rows are
-- selections mistaken for grants, and they are what makes a tester see "already
-- used its Enterprise trial" without ever having reached a card form.
UPDATE "Subscription"
   SET "arrangement" = 'TRIAL_PENDING'
 WHERE "arrangement" = 'ENTERPRISE_TRIAL'
   AND "trialEndsAt" IS NULL;

-- One trial per organisation, now that the states are distinct.
--
-- Enforced here as well as in the service because the service can only see the
-- row it is asked about, and a second grant would be a billing incident rather
-- than a UI bug.
CREATE UNIQUE INDEX IF NOT EXISTS "Subscription_organisationId_active_trial_key"
    ON "Subscription" ("organisationId")
 WHERE "arrangement" = 'ENTERPRISE_TRIAL' AND "status" = 'ACTIVE_TRIAL';
