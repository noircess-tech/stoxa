# STOXA — Backend Implementation Requirements for Enterprise Pack Free Trial, Payment Verification and Complimentary Access

29 November 2026 · Engineering handoff for the backend team

## A. Existing dependencies and scope

The review used the active web routes and the backend source on GitHub `main` at `9864022`. The routes below were verified in source. Their existence establishes the current contract. Production transaction acceptance and merchant capabilities require separate verification.

- `POST /api/auth/organisation/signup` creates the account and returns an email verification challenge. The email verification `/verify` and `/resend` routes resolve or renew the challenge. Verification and `POST /api/auth/organisation/login` issue the HttpOnly session cookie and return account and CSRF data. `GET /api/auth/organisation/session` restores the account and organisation. The session refresh, logout, list and revoke routes support returning users.
- `POST /api/organisations` takes the approved registration details. It requires a verified setup session and CSRF. It returns `201` with `organisationId`, active owner membership and onboarding progress. The registration transaction creates the owner relationship and `CHOOSE_PLAN` progress.
- `GET /api/subscription/plans` returns the public plan array with `code`, `name`, `currency`, `monthlyPriceMinor`, `annualDiscountBps`, `includedUsers` and `moduleCodes`. The paid Enterprise product remains `ENTERPRISE`. Its existing prices, seats and module codes are the source for the trial entitlements and scheduled price.
- `GET /api/organisations/{id}/subscription` returns `{ subscription: null }` or the saved `{ plan, billingCycle, status, totalMinor }` selection. `POST` on the same route takes `{ planCode, billingCycle }`, requires owner and CSRF, and returns the organisation ID, selection and onboarding progress.
- `GET /api/organisations/{id}/payments/quote` takes `planCode` and `billingCycle`. It returns the server-calculated KES amount in minor units and method availability. `POST /payments` accepts the plan, cycle, method, expected amount and idempotency key, plus the method-specific phone or Till when applicable. The current validator requires a positive amount. `GET /payments/{paymentId}` reads and may reconcile the owned attempt. Card setup returns a Paystack access code for InlineJS. The current `POST /api/payments/webhook` validates Paystack’s signature and applies payment reconciliation.
- Current paid checkout also supports immediate reconciliation with `?check=now`, reports `409 PAYMENT_NOT_STARTED` for a definitive provider refusal, and has an individual M-PESA Charge integration plus an authenticated `POST /payments/{paymentId}/otp` route. The pending response still needs to expose whether Paystack requires an OTP. Till and PesaLink still need method-specific provider initialization and verified readiness before public enablement.
- `GET /api/organisations/{id}/onboarding` returns the next step, completion timestamp and latest payment summary or explicit `payment: null`. Paid reconciliation writes the subscription period and advances onboarding to `COMPLETE`. The write of a confirmed attempt and the activation write currently have separate failure boundaries.
- `GET /api/organisations/{id}/workspace` uses active membership and returns organisation details plus plan name, subscription status, billing cycle, seats and module codes. Plan-derived codes support presentation. Financial and operational entitlement enforcement requires a server-side rule.
- The frontend has protected owner routes with cookie sessions and CSRF writes. Its platform-admin modules are empty scaffolds and have no mounted administration application. Admin operations below are proposed dependencies.
- Trial eligibility, timed offers, verification-only attempts, grant authorization, consent, billing management, trial lifecycle and notification feeds require new backend support. Paystack’s existing signed webhook is the entry point for expanding provider reconciliation.

Reference paths are `backend/src/app.js`, `backend/src/modules/organisations`, `backend/src/modules/payments`, `backend/src/modules/authentication`, and `backend/prisma/schema.prisma`. The figures and types below describe proposed additions to the documented Prisma schema.

## B. Persistence and migration

| Record | Proposed fields and constraints |
| --- | --- |
| Trial policy | `id` UUID or CUID, `planId` FK, `enabled` boolean, `durationMonths` small integer initially 5, `discountBps` integer initially 10000, `verificationMode` enum initially `UNAVAILABLE`, terms version, versioned copy and effective timestamps. Require one current policy per plan and keep historical versions immutable. |
| Trial consumption | `organisationId` and `planId` FKs, `subscriptionId` FK, policy revision, `reservedAt`, `consumedAt`, `startsAt`, `expiresAt`, disposition. Enforce one consumption per eligible organisation and Enterprise plan across cancellation, repeated attempts and account changes. A temporary reservation has a time limit and is released only after a terminal unresolved attempt is reconciled. |
| Subscription | Add arrangement enum `PAID`, `ENTERPRISE_TRIAL`, `COMPLIMENTARY` and lifecycle values. Preserve the existing plan relationship, seats and module allocation. Store UTC dates for trial start, expiry, scheduled billing, paid period, cancellation and conversion. Record snapshot version, currency, recurring amount in integer minor units, cycle, renewal consent link, provider subscription reference and activation version. Complimentary arrangements may have a nullable billing cycle. |
| Verification attempt | Extend PaymentAttempt with arrangement or purpose, quote ID, separate verification amount, verification status, provider customer and transaction references, provider mode, verification method, safe activation status and failure category. Use a unique provider reference per merchant and mode and unique idempotency key per tenant and purpose. Persist short-lived popup credentials with expiry if required for resume. Keep recurring authorization out of browser payloads and logs. |
| Payment authorization | Owning organisation and customer, encrypted reusable authorization reference, provider integration and mode, provider fingerprint, verification date, revocation status and approved display metadata. Treat the entitlement to charge as a separate consent record. Restrict decryption to the billing service. |
| Consent | Append-only organisation, actor account, amount, currency, cycle, quote revision, accepted terms version, timestamp, consent purpose and revocation timestamp. A renewal consent is specific to the terms and future price reviewed. Require a new consent when material terms change. |
| Refund | Verification attempt FK with unique refund purpose, integer amount, provider refund reference and safely mapped state, timestamps for initiation and provider completion. Enforce at most one full verification refund for an approved KES 3.00 transaction. |
| Complimentary grant | Organisation, plan, approver, approval reason, starts and optional expires timestamps, approval and revocation audit references. Enforce zero price and disabled renewal and keep one effective grant per organisation. |
| Billing operations | Checkout quotes, renewal periods, scheduled first payment, provider events, invoice records and notification outbox. Use durable idempotency constraints for every conversion, renewal, refund, grant and reminder. |
| Audit log | Record actor, organisation, action, resource, state transition, correlation reference, UTC timestamp and outcome. Exclude secrets and raw payment credentials. |

Roll out additive nullable columns and enums before deploying query paths that select them. Backfill existing subscriptions as `PAID` and retain existing attempts, statuses and references. Add uniqueness and required constraints after checking for conflicts. Apply migrations against the same database production uses and confirm the deployed Prisma client matches the schema before enabling any feature. Keep the trial feature disabled while rolling out. Use a controlled migration step outside a frontend deployment.

New trial dates represent one **calendar** month from verified activation using the agreed billing timezone, Africa/Nairobi. Clamp invalid month-end dates to the final day of the target month and convert the result to UTC for persistence. Existing active trials retain their stored expiry dates. Define exact handling of leap years and subscription cycles in tests. Refund and trial expiry dates have distinct meanings.

## C. Frontend API contracts

Use the existing same-origin API client, cookie session and `X-CSRF-Token` for writes. Apply tenant scoping on every handler. Reads require the relevant active organisation membership. Eligibility, payment initialization, selection changes and billing actions require an authorised owner unless the route explicitly uses a platform or service role. Return `Cache-Control: no-store` for protected billing objects. Use safe `{ code, message }` errors and appropriate `Retry-After` on rate-limited operations.

### Catalogue and eligibility

- Retain `GET /api/subscription/plans` without changing paid prices or required fields for existing clients. Publish prices in KES minor units. Optional public policy metadata can support later marketing uses. The frontend checks actual eligibility at selection time.
- Add `GET /api/organisations/{id}/subscription/trial` for `getEnterpriseTrialOffer`. It takes the organisation path parameter and has no request body. After resolving owner access and the Enterprise policy, return `200` with `{ eligible: false, reason }` or the following positive response:

```json
{
  "eligible": true,
  "offer": {
    "offerId": "<immutable eligibility and policy version>",
    "planCode": "ENTERPRISE",
    "currency": "KES",
    "durationMonths": 5,
    "discountBps": 10000,
    "subscriptionAmountMinor": 0,
    "terms": {
      "version": "<terms version>",
      "trial": "<trial terms>",
      "renewal": "<automatic renewal terms>",
      "cancellation": "<cancellation terms>"
    }
  }
}
```

Re-evaluate eligibility against registration, grant status, existing subscriptions, prior consumption and policy validity on every write. Return `401` for expired sessions, `403` for insufficient roles, and `503 TRIAL_UNAVAILABLE` when eligibility cannot be computed. The read has no enrollment side effect.

### Save and restore selection

- Extend `POST /api/organisations/{id}/subscription`. The existing `{ planCode, billingCycle }` represents an immediate paid subscription. A trial adds `{ arrangement: "ENTERPRISE_TRIAL", offerId }`. Accept only Enterprise and a current eligible offer for the trial arrangement. Reject explicit complimentary selections here.
- Retain the current successful response fields and add `arrangement` and `trialOffer` for a trial, where `trialOffer` is the same `offer` object returned by eligibility. Return the same fields inside `subscription` for the corresponding GET. An unchanged request may return the saved selection. Refuse plan, cycle or arrangement changes while an open payment exists.
- Return `409 TRIAL_INELIGIBLE`, `409 OPEN_PAYMENT_EXISTS` or `409 OFFER_CHANGED` for conflicts. Return `422` for invalid plan, arrangement or cycle. Atomically lock the subscription and check existing attempts before writes. Consumers are `SubscriptionContext`, the billing cycle page, and `getOnboardingResume`.

### Checkout quote

- Extend `GET /api/organisations/{id}/payments/quote`. Keep the existing paid query and response. A trial adds `arrangement=ENTERPRISE_TRIAL&offerId=<id>`. Validate that the owner has saved this trial, plan, cycle and offer version. Return `200` with the following shape:

```json
{
  "planCode": "ENTERPRISE",
  "billingCycle": "MONTHLY",
  "arrangement": "ENTERPRISE_TRIAL",
  "quoteId": "<tenant-bound expiring version>",
  "currency": "KES",
  "amountMinor": 0,
  "methods": [{ "method": "CARD", "available": false }],
  "trial": {
    "offer": "<same offer object as the eligibility response>",
    "recurringAmountMinor": 3999900,
    "verification": { "mode": "UNAVAILABLE", "amountMinor": null },
    "startAt": null,
    "expiresAt": null,
    "firstBillingAt": null
  }
}
```

The sample recurring amount illustrates the monthly Enterprise quote. Compute the actual value from the server catalogue and selected cycle. Return verified schedule dates when available. Set `verification.mode: "ZERO_AMOUNT"`, `verification.amountMinor: 0` and an available card only after a supported hosted verification flow is confirmed for STOXA’s Paystack account. A normal Paystack transaction initialized at zero is unsupported. Reissue stale quotes without mutating previous consent. Use `409 PRICE_CHANGED`, `409 OFFER_CHANGED`, `422` for invalid input, and `503` as appropriate. The consumer is `getPaymentQuote` in the paid and trial checkout forms.

### Initialize or recover an attempt

- Extend the existing `POST /api/organisations/{id}/payments` for trial verification. Preserve existing paid parameters and positive-amount validation. A trial request sends `{ arrangement: "ENTERPRISE_TRIAL", planCode: "ENTERPRISE", billingCycle, method: "CARD", expectedAmountMinor: 0, quoteId, consent: { accepted: true, termsVersion }, idempotencyKey }`. An explicit retry can add `retryOfPaymentId` for either arrangement. Use this as an assertion against the latest owned attempt.
- Before calling the provider, validate current terms, provider capability, trial limits, pricing, account, quote expiry, consent, request identity and existing attempts. Never forward the trial subscription amount to the standard positive-value transaction endpoint.
- In one transaction lock the subscription, preserve or create the attempt and record consent. Return that attempt on identical idempotent repeats and reject parameter drift for the same key. Return `201` for creation or `200` for a replay. Use `409 OPEN_PAYMENT_EXISTS`, `409 ALREADY_VERIFIED`, `409 PRICE_CHANGED`, `409 TRIAL_QUOTE_EXPIRED`, `422 TRIAL_VERIFICATION_UNAVAILABLE`, `422 CONSENT_REQUIRED`, or a provider failure with correlation metadata. Account and attempt rate limits apply even under concurrent retries.
- Bind one provider reference to an attempt before the first external call. A timeout means the attempt remains unresolved until provider reconciliation. A new idempotency key never authorizes duplication while an accepted or unresolved attempt exists. Consumers are `useCheckout` and both checkout forms.

### Attempt status, activation and refund details

- Extend `GET /api/organisations/{id}/payments/{paymentId}`. Check ownership before lookup and use uniform `404` for unknown or cross-tenant IDs. Return stable attempt states `PENDING`, `PROCESSING`, `CONFIRMED`, `FAILED`, `CANCELLED`, `EXPIRED`. A real provider result governs state. `retryAllowed` conveys a fresh authorization to request a replacement terminal attempt. A cancelled popup triggers a lookup. The terminal cancellation event or reconciliation determines whether the attempt is still payable.
- Retain the existing ID, method, currency, amount and reference. A paid attempt may include top-level `organisationStatus` with the same activation vocabulary as the trial organisation state. For a trial add `arrangement: "ENTERPRISE_TRIAL"`, `amountMinor: 0` as the subscription fee, and `trial: { verificationStatus, activationStatus, organisationStatus, verificationMode, verificationAmountMinor, refundStatus }`. Verification uses `AWAITING_CHECKOUT`, `PENDING`, `VERIFIED`, `FAILED`, `CANCELLED`. Both activation fields use `NOT_STARTED`, `PENDING`, `ACTIVE`, `FAILED`. A nullable refund status uses `PENDING`, `COMPLETED`, `FAILED`. Support may keep provider details outside this DTO.
- Include the short-lived `accessCode` only for the authorized card checkout state. For the trial frontend that is a confirmed zero-charge option in `AWAITING_CHECKOUT`. Require a separate product approval and frontend release to offer a temporary verification charge. Responses for previously processed refunds can already be displayed when their fields are present.
- Ensure a verified trial cannot return `retryAllowed: true`. Return confirmed state only after independent verification and required reusable authorization validation. Include `401`, `403`, `404` and `503` responses as applicable. Consumers are Payment Status, Checkout recovery, and Organisation Activation.
- Extend `GET /api/organisations/{id}/onboarding` with `payment: null` or `{ paymentId, method, status, amountMinor, currency, arrangement }` and the latest authorized activation. Preserve `CHOOSE_PLAN`, `COMPLETE_PAYMENT`, and `COMPLETE`. A complimentary grant can return `activation: { arrangement: "COMPLIMENTARY", authorized: true, status, planName, amountMinor: 0, paymentExempt: true, autoRenewal: false, expiresAt }`. The status uses `PENDING`, `ACTIVE`, or `FAILED`. Only return this object after validating the effective grant. Keep trial activation progress in the payment attempt and onboarding records. Return `COMPLETE` after workspace activation succeeds. Consumers are `getOnboardingResume`, the checkout guard and both activation pages.
- Implement trial activation and organisation activation as idempotent backend operations, invoked by reconciliation, queue or a verified service account. If an operations endpoint is needed, propose `POST /api/internal/organisations/{id}/activation/reconcile` with `{ attemptId, activationVersion }` or `{ grantId, activationVersion }`. Require a narrowly scoped service identity. Return `202` with operation ID for a queued operation and `200` for already applied. Validate arrangement, ownership, current verified evidence and completion version. Use `409` for incompatible state. The frontend uses the existing status reads as its consumer of the resulting state.

### Billing data, entitlements and customer actions

- Extend `GET /api/organisations/{id}/workspace` with `subscription.arrangement`, states listed below, `accessGranted`, subscription amount and next scheduled billing information. Return `currentAmountMinor`, `upcomingAmountMinor`, `nextBillingAt`, `renewsAt`, `trial: { startAt, expiresAt, discountBps }`, `complimentary: { expiresAt }`, `paymentExempt`, `verificationStatus`, `refundStatus`, `autoRenewal`, `actions`, `billingHistory` and `notices` where applicable. Keep plan name, seats and module codes. Allow authorized billing reads after expiration, suspension or lapse so the customer can recover. Protected business operations require current entitlements.
- `actions` consists of `MANAGE`, `UPDATE_PAYMENT_METHOD`, `CANCEL_RENEWAL`, `CANCEL_TRIAL` and/or `PURCHASE_PAID` as allowed. Use `billingHistory: [{ id, at, amountMinor, currency, status }]` with status `PAID`, `FAILED` or `REFUNDED`. Use `notices: [{ id, type, at }]` for the event types in section H. Query and paginate larger billing records with a read-only cursor endpoint if needed. The dashboard’s first page uses this embedded summary. Refund readback uses the payment-status endpoint earlier in this section.
- Add `POST /api/organisations/{id}/subscription/actions` with `{ action, idempotencyKey }`. Validate owner permission, state, account and entitlement to perform each action. Return `{ status: "ACCEPTED" | "PENDING", managementUrl?, next? }`. Return short-lived HTTPS Paystack management URLs only when valid. The UI accepts the documented `paystack.com` and `checkout.paystack.com` hostnames. Revoke consent and renewal in a controlled operation before any scheduled charge can claim it. For `PURCHASE_PAID`, first make the subscription eligible for plan selection, then return `next: "CHOOSE_PLAN"`. The customer reviews a paid quote in checkout. For unavailable, unauthorized or concurrent operations return `403`, `409`, `422` or `503`. Consumers are Subscription and Billing Details.
- Keep eligibility, entitlements and billing records private and scoped. Derive effective modules and seat limits from the assigned plan plus the authoritative lifecycle. Use a separate read-only entitlement endpoint only if later clients need it. A proposed `GET /api/organisations/{id}/entitlements` returns `{ planCode, moduleCodes, includedUsers, accessGranted }` with the same membership and `401`/`403`/`404` behavior. It has no write and the current frontend reads equivalent fields from `/workspace`.

### Platform administration

These endpoints prepare the future platform portal. Require an enabled platform session, dedicated trial or grant permission, administrative audit logging and CSRF protection. Organisation roles alone confer no administrative permission.

| Endpoint | Input and outcome |
| --- | --- |
| `GET /api/platform/subscription-trials` | Filter by plan, state and date and accept a cursor. Return tenant-safe summaries, status, verification and refund status, upcoming conversion counts, and paginated results. Scope totals to the administrator’s permitted tenant set. |
| `PUT /api/platform/subscription-trials/policies/{planCode}` | Accept enabled flag, duration in calendar months, terms version, expected policy revision and idempotency key. Validate single current policy and supported verification modes. Return the new version with effective time or `409` on stale revision. |
| `POST /api/platform/subscription-trials/{trialId}/actions` | Accept `EXTEND` or `REVOKE`, reason, new expiry if extending, expected revision and idempotency key. Return the updated state or a queued operation. Reconcile Paystack’s scheduled conversion with approved changes. |
| `POST /api/platform/organisations/{id}/complimentary-grants` | Accept plan code, expiry, reason and idempotency key. Validate internal eligibility, current subscription conflicts and the administrator’s grant authority. Return `201` with the grant ID, approval and activation status or `409` when a conflicting arrangement exists. Record approval separately from creation when dual approval is required. |
| `POST /api/platform/complimentary-grants/{grantId}/revoke` | Accept reason, expected revision and idempotency key. Return the revoked state or an accepted reconciliation operation and remove access according to policy. |

Return `401` for expired authentication, `403` for missing platform permissions, `404` for unknown scoped objects, `409` for stale or conflicting operations, `422` for invalid limits or dates, and `429` for operator throttling. The future Admin portal consumes these endpoints. Aggregate conversion statistics by policy version and time range to count trials once.

## D. Paystack feasibility and backend integration

- **Existing hosted Checkout.** The backend initializes a transaction and returns a short-lived access code. InlineJS resumes that transaction. A callback schedules a server check. The documented transaction minimum for KES is **KES 3.00**. A KES 0.00 transaction through the current hosted initializer is rejected. [Checkout](https://paystack.com/docs/v2/payments/online/checkout) · [InlineJS](https://paystack.com/docs/v2/ke/developer-tools/inline-js) · [Supported currencies and minimums](https://paystack.com/docs/v2/api/supported-currencies)
- **Zero-amount card verification.** Paystack’s separate card verification documentation includes a zero-charge authorization endpoint with a raw card payload and a 3DS step. The public docs reviewed provide no hosted Inline Checkout equivalent for the current Kenyan STOXA setup. Its card preauthorization guide describes a separate ZAR product limited to approved South African businesses. Request written confirmation from Paystack of a KES hosted zero-charge instrument compatible with InlineJS and reusable authorization for the STOXA merchant account. Obtain exact initialization parameters, popup compatibility, verification result, events, token reusability, supported card types and rollout conditions. Keep live trial checkout unavailable until this is proven. [Card verification](https://paystack.com/docs/payments/charge-card/#card-verification) · [Card preauthorization](https://paystack.com/docs/payments/card-preauthorization/)
- **Alternative subject to explicit approval.** A temporary KES 3.00 card charge through the existing card-only popup is at the documented KES minimum. After independent success verification, a full refund may be requested with a unique refund reference. Model zero subscription fee, KES 3.00 verification, expected KES 3.00 refund, and zero net subscription cost as separate amounts. Confirm merchant eligibility, fees, refund timing, supported issuers and whether the specific authorization remains reusable after refund before proposing launch. Provider processed status and bank receipt can occur at different times. The frontend never promises an immediate refund. [Refund API](https://paystack.com/docs/api/refund/) · [Refund lifecycle](https://paystack.com/docs/payments/refunds/)
- **Reconciliation.** Verify provider status, amount, currency, transaction reference, channel, merchant, customer binding and provider mode against the stored intent. Confirm authorization is reusable and valid for the matching customer and recurring use. A provider success response for a small verification charge must be classified as verification. The paid invoice and subscription activation rules remain independent. Authenticate webhooks using HMAC SHA-512 on the raw body and compare signatures in constant time. Persist event identity and process at least once with idempotent effects. Handle retries and out-of-order events. Reconcile with provider reads after missed callbacks, expiry, pending refunds and uncertain outages. [Verify payments](https://paystack.com/docs/payments/verify-payments/) · [Webhooks](https://paystack.com/docs/payments/webhooks/)
- **First debit and recurrence.** For an approved reusable card authorization and active consent, either create a Paystack subscription for the plan with `start_date` equal to the first scheduled debit or use STOXA’s controlled scheduler with the charge-authorization API. Choose exactly one charging authority. Adding a Paystack plan to a normal transaction initialization charges the plan price at setup and is unsuitable for the free period. Paystack’s recurring subscription feature requires an existing reusable authorization. Mobile money authorization is unavailable for normal recurring card-style billing. Persist outcome events and define your own follow-up on failed scheduled charges as appropriate to the selected provider architecture. [Create subscription](https://paystack.com/docs/v2/api/subscription) · [Recurring payments in Kenya](https://paystack.com/docs/v2/ke/payments/recurring)

## E. Activation rules

1. **Paid.** Confirm the full charge and currency for the current approved price and billing cycle. Commit the paid invoice, subscription period and entitlements once. Queue the workspace transition with a durable retry path. A failed activation retains the confirmed payment for reconciliation.
2. **Enterprise trial.** Validate eligibility and current recurring consent before creating a verification attempt. Check binding and success with the provider and retain any reusable card authorization securely. Consume the unique trial participation record and start the one-calendar-month period exactly once. Set Enterprise entitlements and schedule a permitted first debit. Complete the organisation handoff only after activation succeeds. Existing active trials retain their stored expiry dates.
3. **Complimentary.** Check the backend grant, platform authorization, effective dates and allowed plan. Create or update a zero-price, renewal-disabled arrangement. Apply the plan’s entitlements and activate the workspace once. This authorization originates in platform administration and works without a payment attempt. On revocation or expiry, remove complimentary entitlements unless another independently valid subscription applies.

Use a transaction and outbox for state changes and dispatch. A unique activation identity links the organization and its billing evidence to the workspace transition. Retrying an activation performs reconciliation rather than requesting a second payment.

## F. Subscription lifecycle

- Paid onboarding follows `PENDING_PAYMENT → ACTIVE → PAST_DUE | CANCELLED | SUSPENDED | EXPIRED`. Renewals require current consent and a verified, eligible charge. A failed debit opens a controlled recovery or grace workflow.
- Trial onboarding follows `PENDING_VERIFICATION → ACTIVE_TRIAL → ACTIVE` on verified paid conversion, or `TRIAL_EXPIRED` if the trial ends without a paid period. Verification failure keeps the trial inactive. Cancellation can disable renewal while leaving trial access until the agreed expiry. An immediate cancellation ends trial entitlements on the effective date. A failed first debit moves into the defined past-due or expired policy. Conversion creates a paid period only after confirmation.
- Complimentary follows `approval → ACTIVE_COMPLIMENTARY → EXPIRED | CANCELLED | SUSPENDED`. Revocation and expiry update authorisation promptly. A later paid subscription has its own selection and verification steps.
- Keep lifecycle status distinct from organisation provisioning, refund state, payment method verification and consent. Return `accessGranted` from policy and enforce the same restrictions in each business service. Preserve business data according to the agreed retention policy. Preserve required audit and billing history when access expires. Never infer retention policy from the browser countdown.

## G. Back navigation and checkout recovery

1. Return the latest tenant-scoped payment through `/onboarding` and check the exact attempt via `GET /payments/{paymentId}`. The checkout can render the saved selection and existing status after Back, browser history return, refresh or sign-in.
2. A pending or unknown result preserves the attempt and keeps a new payment locked. A verified result exposes the activation path. Report cancellation, failure or expiry only after the authoritative state permits a retry. A local popup close is just a status refresh signal.
3. The new attempt may reference `retryOfPaymentId`. On submit, acquire a database lock, recheck the latest attempt and provider state, and require explicit retry eligibility before minting a new provider reference. Maintain a single open attempt per checkout purpose through a uniqueness constraint or transaction lock.
4. For timeout after provider initialization, recover by the stored provider reference and original idempotency key. Reconcile late success before accepting a replacement charge. Apply at most one subscription activation even when webhooks, polling and browser recovery race.
5. Access codes must expire and should be limited to the attempt and owner. The browser retains opaque attempt and idempotency identifiers in session storage. The backend owns consent, plan, cycle, status, verification evidence and retry eligibility.

## H. Jobs, outbox and notifications

- On verified activation, enqueue `PAYMENT_METHOD_VERIFIED` and `TRIAL_ACTIVATED`. Schedule reminders by expiry and tenant timezone at 30, 7 and 1 calendar days, yielding `TRIAL_EXPIRY_30_DAYS`, `TRIAL_EXPIRY_7_DAYS`, and `TRIAL_EXPIRY_1_DAY`. Reconcile on extension or cancellation.
- Create `BILLING_UPCOMING` consistently with the elected scheduler or provider invoice event. On conversion, emit `TRIAL_CONVERTED` only after a verified full-price first payment. Emit `BILLING_FAILED` for provider-confirmed failure and update state under the grace policy.
- Emit `TRIAL_CANCELLED`, `TRIAL_EXPIRED` and `RENEWAL_CANCELLED` at their effective transitions. Reconcile complimentary expiry in a scheduled sweep plus an authorization-time check.
- Where an approved verification charge exists, track refund request and completion with `VERIFICATION_REFUND_INITIATED`, `VERIFICATION_REFUND_COMPLETED` and `VERIFICATION_REFUND_FAILED`. Use webhooks plus a periodic reconciliation of pending refunds.
- Deduplicate by subscription or attempt, event type and effective version or time window. Use a durable outbox with a stable delivery key. Delivery failures retry safely without duplicating invoices, access changes or customer messages. Billing history and notices must expose only safe summaries.

## I. Security and operational controls

Use verified sessions, owner permissions, separate platform roles, tenant-bound offer IDs and conditional writes. Canonicalize organisation identity for abuse checks using approved company identifiers where applicable and rate-limit eligibility and verification. Scope idempotency keys to tenant, purpose and fingerprint, with atomic claims and uniqueness across jobs. Apply provider mode and merchant verification to every match. Encrypt Paystack credentials and reusable authorization references under restricted server identities. Minimize logs, and retain provider diagnostics using redacted method, channel, currency, reference correlation and response code. Enforce entitlement checks whenever business operations run. Test both webhook signature verification and replay handling. Reject public billing bypass and price or consent tampering. Keep a reversible feature switch and migration diagnostics for operational recovery.

## J. Backend acceptance checklist

- New, consumed, suspended, concurrent, duplicate organisation, tampered and expired trial eligibility.
- Existing Starter, Growth, Business and immediate Enterprise purchase with unchanged prices and billing cycles.
- Consent missing or out of date, quote mismatch, unsupported hosted verification, interruption, invalid card, fraud and account mismatch.
- Verified provider evidence, duplicate and delayed webhooks, forged payloads, amount or currency mismatch, cancelled popup and provider timeouts.
- Refresh and Back with pending, unknown, expired, failed, cancelled or confirmed attempt. Double submissions, different keys and stale UI tabs.
- Trial activation once, calendar-month boundaries, workspace activation recovery, accurate seats and modules.
- Renewal cancellation competing with the first debit, one-calendar-month expiry, trial extension, conversion, payment failure and delinquent partner recovery. Existing active trials keep their original expiry dates.
- If approved, KES 3.00 verification, refund exactly once, rejected refunds, changed provider status and reusable authorization after refund.
- Platform approval and revocation, complimentary expiry, audit and unauthorised or cross-tenant requests.
- Restricted billing reads after expiry, secure actions, no leaked provider credentials, idempotent notification delivery and complete archive retention.
- Test-mode integration and contract validation with the frontend. Confirm deployments with migrations applied in staging before any separately authorized production test.

## K. Implementation order and production gates

1. **Production paid-flow baseline.** Confirm the payment-attempt migration and correct KES merchant/channel configuration. Add safe provider diagnostics, atomic attempt claims, recovery from confirmation to activation, and authoritative retry eligibility. The web Back loop can then handle pending and terminal attempts for all paid plans.
2. **Trial catalogue and persistence.** Add policy, consumption, consent, selection and quote contracts. Preserve Enterprise pricing and entitlements. Deploy with verification unavailable. The web can show the one-calendar-month offer, eligibility, selected cycle and authoritative quote when those endpoints are operational.
3. **Provider decision.** Obtain Paystack’s confirmation of a hosted KES zero-charge path. If absent, obtain explicit business approval and verify the temporary charge, refund and authorization economics in Test Mode before designing that branch. Keep the customer launch gate closed until approved provider evidence and integration tests are complete.
4. **Verification, activation and billing.** Implement verified attempt reconciliation, atomic trial consumption, workspace activation, secure reusable authorization and consent, scheduled conversion, cancellation, and billing reads. The web test fixtures must be replaced by real staging responses for acceptance. Verify a full transition from eligibility through workspace readiness and a test-mode first debit using controlled dates.
5. **Complimentary and administration.** Implement permissioned grants, expiry enforcement and audit. Then expose operator controls in the existing platform app once that app is available. The web complimentary route can be enabled when the backend returns the authorized activation payload.
6. **Operations readiness.** Verify reminders, refund and charge events, retry races, tenant isolation, monitoring and rollback. Enable the public trial only when the accepted verification path, billing schedule, consent and authoritative activation meet the preceding gates.
