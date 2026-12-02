# Billing lifecycle handoff

## Scope implemented in this batch

1. Durable period-keyed renewal/conversion invoices, immutable KES amounts including purchased add-ons, owner-only billing history and checkout. Card uses the existing inline popup; wallet/Till use direct charges; PesaLink instructions persist across reload. Existing merchant/amount gates apply. Every NEW collection requires explicit expected amount confirmation. Unknown provider results remain pending, not retryable.
2. Reusable card authorization captured only after a verified debit and explicit recorded consent. Codes are AES-256-GCM encrypted under an owner-provisioned key, never returned to browsers. Automatic collection requires explicit enablement, active consent, non-revoked authorization, due invoice and uncancelled eligible subscription. Independent provider verification binds reference/tenant/invoice/collection/purpose/channel/KES/amount before granting access. Cancellation revokes authorization and voids unpaid invoices. An owner can explicitly reopen a resolved unpaid invoice for manual renewal without re-enabling automatic consent; pre-cancellation late debits do not reopen access. Definitive failures have 1-day/3-day backoff and a three-attempt ceiling; timeouts do not cause another charge.
3. Event-based notices, deduplicated trial reminders (30/7/1 days), billing/expiry notices and an outbox with atomic leases, transport idempotency keys, exponential retry and an eight-attempt dead-letter state. Cron wiring exists; switches are OFF by default.
4. Platform-administrator-only complimentary approval and revocation, with explicit saved plan, reason, approver and expiry. Verified active OWNER required. No payment attempt is created. Existing paid/trial subscriptions cannot silently be overwritten. Approval/revocation is audited; expiry/revocation denies access and resource mutations.
5. Tenant-lock-protected module and capacity enforcement in the SAME transaction as resource/member creation. Covers branch and warehouse locations, POS registers and pending/active member seats. Missing/unknown capacity fails closed. Subscription expiry or revoked complimentary access blocks mutations immediately. There are no other business-domain mutation endpoints implemented in this repository; future module handlers MUST call `assertEntitlement` in their mutation transaction.

## Database / deployment

New additive migration: `20261202160000_billing_lifecycle` (one explicit transaction).

Vercel production installation now runs `scripts/deploy-database.mjs` before `prisma generate`. It invokes the pinned local Prisma `migrate deploy` and aborts the build on failure; preview builds NEVER migrate a potentially shared database. This assumes the earlier seven migration records reconciled in production by the user are present. No database reset, `db push`, or historical schema replacement is used.

A green build is not a live payment acceptance test. Verify the deployed SHA, migration completion, owner GET/POST, and runtime logs after merge.

## Owner-controlled operational settings — do not enable charging blindly

- `BILLING_AUTHORIZATION_KEY`: random 32 bytes encoded as base64. Provision before funded reusable-card acceptance. Do not rotate without re-encrypting existing records. Not generated/stored by this batch.
- `BILLING_SCHEDULER_ENABLED=true`: enables authenticated schedule processing. OFF by default.
- `BILLING_NOTICES_ENABLED=true`: enables outbox delivery through configured `RESEND_API_KEY` and `RESEND_FROM`. OFF by default.
- `BILLING_AUTOMATIC_COLLECTION_ENABLED=true`: permits actual reusable-card collection. OFF by default. Emmanuel must complete merchant/funded acceptance before enabling it for real customers.
- `CRON_SECRET`: at least 32 random characters. Vercel sends this as Bearer authorization for the daily 06:00 UTC GET cron.
- `BILLING_WORKER_SECRET`: at least 32 random characters, for a manually invoked POST worker. Separate from sessions/provider credentials.

Worker processing is bounded to 500 subscriptions, 100 pending collections, 100 due invoices and 100 notices per invocation. This exceeds the stated two-person prelaunch usage; scale-out cursor/partition scheduling is required before exceeding these bounds. Do not describe this as an unbounded production queue service.

## Routes

All organisation routes use session authentication and active tenant membership. Writes use CSRF and OWNER authorization; billing reads also require OWNER.

- GET `/api/organisations/:id/subscription/billing`
- POST `/api/organisations/:id/subscription/invoices`
- POST `/api/organisations/:id/subscription/invoices/:invoiceId/pay` with method, expectedAmountMinor, idempotencyKey, and method-specific phoneNumber/tillNumber.
- GET `/api/organisations/:id/subscription/collections/:collectionId`
- POST `/api/organisations/:id/resources` with `type: BRANCH|WAREHOUSE|REGISTER` and name.
- POST `/api/organisations/:id/members` with verified existing accountId; creates a PENDING STAFF membership, never grants an arbitrary privileged role.
- POST `/api/billing-operations/organisations/:id/complimentary` with `action: APPROVE|REVOKE`, reason, and for approval the saved planCode and expiresAt. A real activated, unsuspended/unrevoked SUPER_ADMIN or PLATFORM_ADMIN is independently checked in the database. Customer OWNER does not confer this privilege.
- GET/POST `/api/billing-operations/run`: separate scheduler credentials, no customer access.

Renewal `charge.success` webhooks use the existing signature verification and independently verify settlement. Browser redirects/popup messages never grant access.

## Evidence / deliberate boundaries

- Full backend suite: **275/275 passed** on a fresh isolated PostgreSQL 17.6 database, including concurrent invoice creation, collection reservation and capacity enforcement. The runner creates/drops its own random localhost-only test database; it rejects remote database hosts.
- Reproduce: `STOXA_TEST_POSTGRES_ADMIN_URL=<isolated-local-admin-url> npm run test:postgres` from backend. `npm run test:isolated` independently replays migrations and runs the suite on PGlite.
- Browser regressions: **42/42 passed** on Chromium, using mocked API/provider responses, not live payments. The two new renewal tests also passed again after the final UI cleanup. Frontend production build passes.
- Existing trial charges without an immutable saved post-trial price or encrypted reusable authorization are NOT backfilled by guessing. They require support/re-consent before automatic collection.
- Refunds remain manual in the Paystack dashboard. No refund API, webhook/status automation or inferred refund completion is implemented. Refund status remains unknown without independently supplied evidence.
- No payment-method replacement workflow or finance-admin refund-evidence entry screen is added in this five-item batch. Those remain separate handoff scope, not merchant acceptance claims.
- Tax treatment/rate, released modules, Starter Warehouse allowance, actual complimentary organisations and contact recipient remain explicit product/owner decisions; none were invented.
- No live key/environment change, live charge, live refund, new complimentary production grant or production mutation was performed during implementation/testing.

## Emmanuel acceptance checklist

1. Check production migration/build succeeds and active deployment matches merged commit. Check runtime endpoints; do not rely only on Ready.
2. Provision encryption/scheduler secrets and approved merchant/product settings, without enabling automatic charging yet.
3. Funded live card verification: verify exact KES50 debit, explicit current terms, reusable authorization capture, trial dates, saved quote/add-ons and workspace. Manually handle the verification refund in Paystack; do not claim completion from the debit.
4. Enabled wallet/Till/PesaLink renewal: verify amount gates, direct prompts/bank instructions, reload, failure/retry and payment-to-period/workspace settlement.
5. Reusable card renewal/conversion under explicit operational enablement: success, definitive decline/backoff, timeout recovery, cancellation, duplicate/late webhook. Verify cancellation never reopens access after a late settlement.
6. Approve only specifically authorized complimentary organisations with reason/expiry and verify revocation. Check member/location/register limits and expired-module denial.
7. Enable real notice delivery only after sender/recipient checks. Review DEAD notices and PAYMENT_REVIEW_REQUIRED events; do not retry charging uncertain payments.
