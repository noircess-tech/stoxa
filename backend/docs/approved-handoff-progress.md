# Update: billing lifecycle implementation batch

The five-item renewal/collection/notices/complimentary/enforcement batch is now implemented locally. See `billing-lifecycle-handoff.md` for the current implementation, routes, release gates and explicit remaining boundaries. The earlier checklist below is retained as historical context, not a claim that this batch is already live.

# Approved backend handoff — local integration batch

## Release status

This batch is **not ready for release** and has not been committed or pushed. The last pushed commit before this batch is `e4a0b51`. Existing workspace changes were preserved in a Git stash before work started; do not apply that stash blindly.

## Implemented locally

- Normalised 3–30-character usernames, nullable for existing accounts; database format and uniqueness constraints; duplicate handling including uniqueness races.
- Username returned in verification, sign-in and session restore.
- Verified-session, CSRF-protected profile editing, limited to the caller's names and phone.
- Serialised organisation submission with replay of the existing owner organisation.
- Saved TRIAL_PENDING arrangement and offer restoration; configuration-stage restoration.
- Expanded pricing catalogue and server calculation using the real frontend request/response shape.
- Owner/CSRF-protected configuration draft, review and confirmation endpoints; explicit acceptance timestamp.
- Versioned, expiring quotes with a catalogue fingerprint; base discount and explicit annual add-on prices; tax/release/dependency/quantity gates.
- Payment quote/start binding to the saved confirmed configuration; immutable payment snapshot of purchased entitlements.
- Serialised payment reservation, same-key replay and refusal of a second in-flight attempt; configuration/selection changes share the organisation lock.
- Purchased entitlements copied at activation and returned by the workspace projection.
- Explicit recurring-trial consent stored on the attempt; reusable authorisation required before trial grant. Verified charge status is retained independently if reusable authorisation is unavailable.
- Owner-authorised, idempotent cancellation of trial and future renewal; other billing actions are deliberately not advertised.
- Cancellation/expiry remove effective workspace access in the read projection. Activation replay does not re-enable a cancelled grant.
- Active, verified OWNER membership required before onboarding can be completed by activation.
- Production rate limiting uses atomic PostgreSQL counters, stable route scopes and hashed keys; fails closed on shared-storage failure. Development retains memory counters.

## Settings and migrations

New migrations:

1. `20261202000000_account_username`
2. `20261202010000_subscription_configuration`
3. `20261202020000_shared_rate_limits`
4. `20261202030000_billing_events`

Apply migrations and generate the Prisma client before deploying code that selects the new fields. Do not paste the historical `schema-for-supabase.sql` over an existing database; it predates these migrations.

Expanded catalogue is disabled by default. Enabling it requires explicit tax mode/rate and released-module configuration. Starter Warehouse selection remains blocked until its warehouse allocation is supplied. Example variable names are in `backend/.env.example`; sample tax values in tests are fixtures, not product approvals.

Keep Till/PesaLink disabled until merchant support and limits are confirmed. Refunds remain manual. No automatic card charging has been enabled. Cancelled renewal is recorded as a durable opt-out for future billing work.

Production rate-limit storage needs periodic removal of expired `RateLimitBucket` records; a cleanup schedule is not yet configured.

## Checks completed

- 122 targeted tests passed with the trial offer enabled, including frontend/backend pricing parity, configure/confirm/resume, consent, access, provider evidence and rate-limit cases.
- All backend JavaScript syntax checks passed.
- Frontend production build passed (bundle-size warning remains).
- Prisma schema validated using Prisma's WASM DMMF parser: 22 models.
- All migration SQL replayed successfully in isolated PostgreSQL WASM (PGlite), with the existing enum addition/usage split into separate executions. Username format and duplicate constraints were exercised. This is not a Supabase migration check or proof of database concurrency behavior.
- Reproducible isolated suite now runs via `npm run test:isolated`: official in-process Prisma TypeScript generation, fresh in-memory PGlite PostgreSQL wire service, all migrations, serial test files, and environment isolation from production/provider credentials. Latest run: **250 tests passed, zero failures**. This is PostgreSQL WASM, not a real Supabase/concurrency acceptance test.
- Fixed a real Prisma runtime failure found by integration tests: advisory locks return PostgreSQL `void`, which Prisma cannot deserialize; lock SELECTs now cast their result to text.
- Activation/cancellation now write duplicate-safe billing timeline/outbox rows in the same transaction. Owner subscription reads include safe payment history and lifecycle fields. Outbox delivery and scheduling are not implemented. Refund status remains unknown, not inferred.

No live card/mobile-money charge, refund, production migration, secret change or production data mutation was performed.

## Still unfinished — do not describe the approved handoff as complete

- Verify integration/concurrency against a real PostgreSQL service, in addition to the now-working PGlite suite.
- Durable payable invoices, refund evidence history and notification delivery. Billing-event/outbox records and safe payment history are implemented; delivery remains pending.
- Automatic-card renewal/conversion processing with reusable authorisation and recorded consent, idempotent collection and explicit operational enablement. `autoRenewal` remains false; the existing trial renewal wording needs review before release.
- Manual wallet/Till/PesaLink renewal invoices and settlement-to-invoice activation.
- Supported payment-method update/management and paid-conversion action flows.
- Payment confirmations and scheduled trial/renewal reminders with deduplication and delivery retry.
- Manual verification-refund evidence tracking and support confirmation of fees/authorisation behavior. Never infer refund completion from a successful verification charge.
- Approved complimentary organisation list, approver/reason audit and direct activation.
- Reusable backend entitlement guards for module/resource creation endpoints and capacity checks in the same transaction as resource creation. Returning capacity is not equivalent to enforcing it.
- Extend the subscription GET billing details/history contract, not only the workspace projection.
- Contact-inbox ownership and delivery if expected, plus full auth/public submission regression checks.
- Production DB identity/migration checks, deployed-commit verification and authenticated merchant acceptance tests for every enabled method, including failures, retries, duplicate/late webhooks and workspace activation.

Product decisions still needed: tax treatment/rate, released modules, Starter warehouse allowance, complimentary approvals, contact recipient. Only gate the corresponding functionality; do not invent defaults.
