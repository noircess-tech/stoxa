# Sprint 01 — Backend Structure Review

Review of `backend/` on 2026-11-23 against
`STOXA-Sprint-01-Backend-Structure.pdf` (7 pages, "Workspace snapshot / 23 November 2026").

**Verdict in one line:** the PDF is accurate, and what it describes is a *folder plan with a
walking skeleton inside it* — the process boots, `/api/health` works, and the database schema is
fully designed and valid, but **no business endpoint exists yet**.

---

## 1. What is actually implemented

The PDF reports `212 files / 49 folders / 193 zero-byte files`. I reproduced those numbers exactly
(`find backend -type f | wc -l` → 212, `-size 0` → 193). So: **193 of 212 backend files are empty
placeholders (91%)**, including every controller, service, repository, validator, middleware,
job and test.

Nineteen files have content. Eight of them are application source:

| File | Lines | What it does |
| --- | --- | --- |
| `src/app.js` | 24 | `helmet`, `cors`, `express.json`, `GET /api/health`, `notFound`, `errorHandler`. **No router is mounted.** |
| `src/server.js` | 22 | `listen` + `SIGINT`/`SIGTERM` shutdown that disconnects Prisma. |
| `src/config/env.js` | 17 | `dotenv`, validates `PORT` is 1–65535, exports host/port/frontendOrigin/DB URLs. |
| `src/config/database.js` | 18 | `PrismaPg` adapter, caps the pool at 1 when `connection_limit=1`. |
| `src/config/cors.js` | 4 | `cors({ origin: env.frontendOrigin })` — a single origin, no credentials. |
| `src/config/security.js` | 3 | `helmet()` with all defaults. |
| `src/middleware/errorHandler.js` | 17 | Maps `error.status` to a response, hides 5xx detail, logs 5xx. |
| `src/middleware/notFound.js` | 3 | `404 {"error":"Route not found"}`. |

The remaining non-empty files are `package.json`, `package-lock.json`, `eslint.config.js`,
`prisma.config.js`, `README.md`, `.env.example`, `docs/openapi.yaml`, and the two Prisma
migrations plus `migration_lock.toml`.

### Verified working

I ran this, not just read it:

- `npm install` → 294 packages, clean.
- `prisma dev` started a local Postgres; both migrations applied without error → **17 tables**
  (`Account`, `Session`, `AuthChallenge`, `Organisation`, `OrganisationMembership`,
  `BusinessLocation`, `MembershipLocation`, `SubscriptionPlan`, `Subscription`, `PaymentAttempt`,
  `OnboardingProgress`, `OrganisationModuleConfiguration`, `AuditEvent`, `Invitation`,
  `MfaFactor`, `MfaRecoveryCode`, `PlatformRoleAssignment`).
- `GET /api/health` → `200 {"status":"ok","database":"connected"}` with a live DB, and
  `503 {"status":"unavailable","database":"disconnected"}` with an unreachable one. Contract-correct.
- With no DB at all, the process still boots and other routes still serve — good failure mode.
- Malformed JSON → `400 {"error":"Invalid request"}` (thrown by `express.json`, caught by the handler).
- `npx eslint .` → 0 errors across 182 files.
- `helmet` defaults are applied on every response (CSP, HSTS, `X-Frame-Options`, etc.).

### The schema is the real asset

`prisma/schema.prisma` is 413 lines: **17 models, 17 enums**, and it is genuinely good design.

- Separate `Account` from `OrganisationMembership` — one human, many organisations. Correct.
- `Invitation` carries `portal` + *either* `platformRole` *or* `organisationRole`, and the migration
  enforces that with a hand-written `CHECK` constraint (`Invitation_portal_scope_check`). That is
  better than most production multi-tenant schemas.
- Composite tenant keys — `@@unique([organisationId, id])` on `OrganisationMembership` and
  `BusinessLocation`, and `MembershipLocation` uses **composite foreign keys** to both. This makes
  cross-tenant location assignment structurally impossible, not just policy-impossible.
- Sessions store `tokenHash` (`@unique`), never a raw token. Right call.
- `AuthChallenge` has `attempts`, `consumedAt`, `invalidatedAt` — the right fields for replay and
  brute-force control.
- Money is `amountMinor Int` / `monthlyPriceMinor Int`, never float. Correct.
- `PaymentAttempt` has `@@unique([subscriptionId, idempotencyKey])`.

`docs/openapi.yaml` is also honest and useful: 7 paths, 1 marked live, **6 explicitly marked
`x-implementation-status: planned`**.

### What the frontend is doing (context that matters)

The web and mobile clients are also mostly empty — `frontend/src/services/apiClient.js` is 0 bytes,
`LoginPage.jsx` is 0 bytes, and the mobile `authApi.js`/`sessionApi.js`/`paymentApi.js` are 0 bytes.

But `shared/onboarding/registration.mjs` contains a **complete fake backend**: it validates forms,
generates an OTP (`482931`, auto-incrementing on resend), enforces a 10-minute expiry, and blocks
steps out of order. `VerifyEmailPage.jsx` then **prints that code on screen**.

That means the registration UI "works" end to end without any API. It is a good preview, and a trap:
nothing in it will tell you when the real backend disagrees with it.

---

## 2. What is missing

Ranked by dependency, not by glamour.

### Blocking foundations (nothing can ship correctly without these)

1. **No test runner.** `package.json` has no `test` script and no `vitest`/`jest`/`supertest`.
   All 30 test files under `tests/` — plus 5 duplicates under `src/tests/` — are 0 bytes.
   The PDF lists a beautiful test tree; none of it is real. There is also no `.github/` CI.
2. **No error/response contract in code.** `src/utils/AppError.js`, `ApiResponse.js`,
   `asyncHandler.js` are all 0 bytes. Meanwhile OpenAPI specifies `{code, message}` and the live
   handler emits `{error: "..."}`. The contract and the implementation already disagree.
3. **No logging.** `src/config/logger.js` is 0 bytes; the codebase uses `console.log`/`console.error`.
   `requestId.js` is empty, so a 5xx log line cannot be tied to a request. Incident forensics are
   currently impossible.
4. **`generate` output is not in the repo.** `generated/` is gitignored, so a fresh clone cannot
   import `src/app.js` until `prisma generate` runs. I hit this myself.

### Every business endpoint

`docs/openapi.yaml` defines six planned endpoints; **all six are unimplemented**, and none is routed:

| Endpoint | Module folder | State |
| --- | --- | --- |
| `POST /api/auth/organisation/signup` | `modules/authentication` | 0 bytes |
| `POST /api/auth/organisation/email-verification/verify` | `modules/authentication` + `modules/otp` | 0 bytes |
| `POST /api/auth/organisation/email-verification/resend` | same | 0 bytes |
| `POST /api/organisations` | `modules/organisations` | 0 bytes |
| `GET /api/subscription/plans` | `modules/subscription-plans` | 0 bytes |
| `GET /api/organisations/{organisationId}/onboarding` | `modules/onboarding` | 0 bytes |

Also entirely absent from the contract *and* the code: **login, logout, session refresh, and
"who am I"**. The `Session` table exists; nothing reads or writes it.

### Capability gaps

- **Password hashing** — no `bcrypt`/`argon2` dependency exists, and `password.service.js` is empty.
  `Account.passwordHash` is nullable and nothing populates it.
- **Sessions & tokens** — `token.service.js`, `session.service.js` empty. No cookie library installed.
- **CSRF** — `csrfProtection.js` empty, `X-CSRF-Token` is in the contract, no library installed.
- **Rate limiting** — `rateLimiter.js` empty, no `express-rate-limit`, no Redis. The contract promises
  `429` + `Retry-After` on three endpoints and code delivers none.
- **Email** — `config/email.js`, `email.client.js`, `email.service.js` and all four HTML templates are
  0 bytes. There is no mail library. **Nobody can receive a verification code.**
- **Payments** — `mpesa.client/mapper/service.js`, `card.client/service.js`,
  `payment.webhook.controller.js`, `payment.reconciliation.js` all empty.
- **Jobs** — all four job files empty, and there is no scheduler dependency at all. Nothing will ever
  expire a subscription or reconcile a payment.
- **Audit** — `AuditEvent` table exists, `services/auditService.js` is empty, nothing writes to it.
- **Seeding** — `prisma/seed.js`, `scripts/seed-plans.js`, `scripts/bootstrap-super-admin.js` all 0 bytes.
  `SubscriptionPlan` is empty and nothing inserts into it.
- **Auth middleware** — `authenticate`, `authorise`, `requireOrganisation`, `requireVerifiedEmail`,
  `requireActiveSubscription`, `validateRequest` all 0 bytes.

### Structural debt in the scaffold itself

The PDF documents some things the repository does not actually contain:

- It lists **`modules/identity/`, `modules/organisation/`, `modules/subscription/` as "empty folder"**.
  Those three directories **are not in Git** — Git cannot track empty directories. Confirmed with
  `git ls-files backend/src/modules`. They are almost certainly aspirational duplicates of
  `authentication/`, `organisations/`, and `subscriptions/`. Decide and delete.
- **Two competing migration systems**: `prisma/migrations/` (real, 2 migrations) and
  `src/database/migrations/001…015_create_*.sql` (15 files, all 0 bytes). Delete the latter.
- **Two competing test trees**: `tests/` (30 files) and `src/tests/` (5 files). Consolidate to one.
- `backend/docker-compose.yml` and `backend/.gitignore` are committed as **0-byte files** — i.e. they
  exist but do nothing. Docker Compose will fail on an empty file.
- `prisma/seed.js` exists but `package.json` has no `prisma.seed` key, so `prisma db seed` cannot run.

### Two design contradictions to settle before writing code

1. **Onboarding order.** `OnboardingStep` is ordered
   `CHOOSE_PLAN → COMPLETE_PAYMENT → ORGANISATION_PROFILE → …`, but `POST /api/organisations`
   creates the organisation *and* returns `nextStep: CHOOSE_PLAN`, and the frontend flow is
   *account → verify → organisation → plan*. Either the enum order is wrong, or the org is meant to be
   created at step 3. Pick one — this determines the shape of the registration slice.
2. **Plan data lives in two unsynchronised places.** `shared/onboarding/plans.mjs` hardcodes
   `KES 2,999 / 7,999 / 19,999 / 39,999` as a *preview*. The database has no rows. Worse, the preview
   data is **insufficient to seed the table**: `currency` and `annualDiscountBps` are `NOT NULL` with no
   default in the schema, and neither exists in `plans.mjs`.

---

## 3. Security concerns

Ordered by what would hurt most. Several are *not* currently exploitable because the endpoints do not
exist — they are landmines on the path, not open doors. That distinction matters for prioritisation.

### Must fix before the first endpoint ships

**S1 — Cookie sessions with no CSRF story.** The contract uses `stoxa_organisation_session` cookies
plus `X-CSRF-Token`; `cors.js` sets **no `credentials: true`** and `csrfProtection.js` is empty. The
moment a cookie-setting endpoint exists, every state-changing route needs double-submit or
synchroniser-token CSRF, `SameSite=Lax`/`Strict`, and `HttpOnly`+`Secure` in production. The frontend
is on `localhost:5173` and the API on `4000` — that is a **same-site, cross-origin** setup, so
`SameSite=Lax` will work, but `credentials: true` is mandatory and the preflight must allow
`x-csrf-token` (it currently does, only because `cors` reflects requested headers from the allowed origin).

**S2 — OTP brute force is completely unguarded.** A 6-digit code is 10⁶ space, trivially enumerable
in minutes. `AuthChallenge.attempts` exists and nothing increments it; there is no rate limiter and no
`Retry-After` path. Required before `/verify` exists: hashed codes, max ~5 attempts then invalidate,
per-challenge lockout, per-IP and per-account limits, and single-use consumption enforced atomically
(`UPDATE … WHERE consumedAt IS NULL` so two parallel requests cannot both succeed).

**S3 — Store OTPs hashed, and decide what `verifier` means.** The column is called `verifier`; the API
calls it `code`. If that stores the plaintext code, a single database read (or a log line, or a backup)
hands over every pending account. Use **HMAC-SHA256 with a server-side pepper**, not bcrypt: bcrypt
truncates at 72 bytes and its cost factor is wasted on a 6-digit secret, and its per-verify cost is a
DoS lever. Also: never return the code in an API response — the current preview UI does exactly that.

**S4 — Webhooks need the raw body, which `express.json()` already swallowed.**
`app.js` calls `express.json()` globally with no `verify` hook. M-Pesa and card providers sign the
**raw bytes**; signature verification against a re-serialised object fails or, worse, is skipped.
`payment.webhook.controller.js` and the planned `webhook-authenticity.test.js` cannot be built safely
on the current middleware order. Fix: `express.json({ verify: (req,res,buf) => { req.rawBody = buf } })`
or mount `express.raw()` on the webhook path before the JSON parser.

**S5 — Multi-tenant isolation has no enforcement.** The one path-param endpoint in the contract is
`/api/organisations/{organisationId}/onboarding`. Nothing stops a caller supplying *someone else's*
`organisationId`. The schema's composite keys make this *structurally* sound, but `requireOrganisation.js`
is empty. Rule to adopt now: **derive the organisation from the session, never trust the path
param**, and when the param must be used, verify membership in the same query that fetches the row.
`tests/security/organisation-isolation.test.js` is 0 bytes — it should be written at the same time as
the first tenant-scoped endpoint, not later.

### Infrastructure hardening

**S6 — Body size is unbounded by intent.** `express.json()` defaults to 100 kB, so today it is fine —
but it is *implicit*. Set it explicitly (`limit: '100kb'`) and add `express.urlencoded` only if a
form-encoded route ever exists. Also set `app.set('query parser', 'simple')` and cap parameter counts.

**S7 — CORS is a single hardcoded origin.** Verified behaviour: a preflight from `https://evil.example`
returns `Access-Control-Allow-Origin: http://localhost:5173` — correct and safe, the evil origin is
*not* granted. But the config cannot express "local dev + Vercel preview + mobile", which is the actual
deployment shape (Vercel is already connected). Needs an allowlist + explicit rejection, and
`Vary: Origin` is already handled by `cors`.

**S8 — Health check is an unauthenticated DB query.** `GET /api/health` runs `SELECT 1` on every call.
That is an unauthenticated amplification lever against your database. Split into `/api/health/live`
(no DB, for the platform) and a readiness check that is either rate-limited or internal-only.

**S9 — Database errors are printed in full.** On an unreachable DB the server logs the complete Prisma
error including the connection string hostname and port (`127.0.0.1:59999`). Prisma redacts the
password, but a production host/adapter dump is unnecessary. Log a stable code + the request ID.

**S10 — The `generated/prisma/client.ts` import is a deployment landmine.**
`prisma/schema.prisma` sets `moduleFormat = "esm"` and **`importFileExtension = "ts"`**, and
`database.js` imports `../../generated/prisma/client.ts` — a TypeScript file, at runtime, from
JavaScript. It works on Node ≥ 22.18 / 24.3 because type-stripping is on by default, and it runs in
this environment. But `package.json` declares `engines: node >= 24.3.0` without `engine-strict`, so a
developer on Node 20 or a container pinned to `node:22-alpine` fails at *import time* with
`ERR_UNKNOWN_FILE_EXTENSION` — after a successful `npm install` and `prisma generate`. Either drop
`importFileExtension = "ts"` (use `"js"`/omit), or add `.nvmrc` + `engine-strict=true` so it fails loudly
at install instead of mysteriously at boot.

**S11 — Aborted/partial writes have no transaction boundary.** `src/database/transaction.js` is 0 bytes.
`POST /api/organisations` must create `Organisation` + `OrganisationMembership` + `OnboardingProgress`
in **one** transaction or a crash leaves an unownable organisation. Write the helper first.

**S12 — No audit trail writer.** `AuditEvent` is designed and empty. Everything security-relevant
(signup, verify, login, plan change, payment confirmation, role change, admin action) must land there,
with the actor and organisation. Build `auditService.record()` alongside the first endpoint that
writes data, because retrofitting audit calls into 20 modules later never actually happens.

### Schema / migration concerns

**S13 — The checked-in migrations do not match the schema.** Prisma requires list fields to be
`NOT NULL`; the regenerated DDL would be `TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]`. The checked-in SQL has
`"locationIds" TEXT[] DEFAULT ARRAY[]::TEXT[]` and `"moduleCodes" "ModuleCode"[] DEFAULT ARRAY[]::…`
— **no `NOT NULL`**. The migrations were hand-written (the `ALTER TABLE "Organisation" ADD COLUMN` block
and the `CHECK` constraint are not Prisma-generated). Nothing currently detects the drift, because
`prisma migrate dev` needs a shadow database that nobody has run. Add a `db:drift` script
(`prisma migrate diff --from-migrations … --to-schema-datamodel`) to CI.

**S14 — `migrate dev` is a developer-only command being used as the path to production.**
`db:setup` correctly uses `migrate deploy`, but there is no documented production migration step and
no rollback plan. Each migration is forward-only and untested against a copy of real data.

**S15 — Deleting an account or organisation is impossible.** `Session.accountId`,
`AuthChallenge.accountId`, `MfaFactor.accountId` are `ON DELETE RESTRICT`, and
`Subscription.organisationId` is `RESTRICT`. That is a defensible safety choice, but it means a GDPR /
Kenya Data Protection Act erasure request cannot be honoured without a manual multi-table purge.
Decide the retention policy now (soft-delete + anonymise is usually the answer) rather than at audit time.

**S16 — `Organisation.name` is not unique and there is no slug.** Two tenants named "Nairobi Traders"
are both valid, which is fine for the data model but leaves nothing stable for URLs, invoices, or
email routing. Add a `slug` with a uniqueness constraint, or explicitly decide names are never used
as identifiers.

**S17 — Ambiguous idempotency for payments.** `@@unique([subscriptionId, idempotencyKey])` plus
`@@unique([method, providerReference])`: two *different* subscriptions can carry the same
provider reference and collide. Provider references are provider-global, so the constraint is right,
but the client-supplied `idempotencyKey` is scoped per subscription — meaning the same logical retry
across two subscriptions creates two payments. Decide which key the webhook dedupes on, and make it
the provider's `CheckoutRequestID` / charge ID, not the client's.

### Lower priority, worth logging

- **S18** — `errorHandler` returns the literal string `"Invalid request"` for every 4xx. OpenAPI
  specifies `{code, message}`, and a client cannot distinguish "expired code" from "duplicate email"
  from "bad password" without string matching. This will cause frontend bugs that look like backend bugs.
- **S19** — `helmet()` defaults are tuned for HTML apps: on a pure JSON API the CSP is decoration,
  `upgrade-insecure-requests` will confuse local http testing, and HSTS on `localhost` is noisy.
  Use an API-appropriate helmet config and keep CSP for whatever eventually serves the frontend.
- **S20** — `env.js` does not validate `FRONTEND_ORIGIN` as a URL, and a typo silently locks out the
  frontend with a CORS error that looks like a server bug. Validate every env var at boot, fail fast,
  and never default a secret.
- **S21** — `prisma dev` downloads engine binaries from `binaries.prisma.sh`. If that host is blocked
  (it was, in this sandbox), `prisma generate` fails with a TLS error and the app cannot even import.
  Document `PRISMA_SCHEMA_ENGINE_BINARY` / an offline cache in the README, or the next contributor loses a day.
- **S22** — `package.json` pins `@prisma/client` and `prisma` to **exact** `7.10.1` but `express`,
  `helmet`, `cors` to `^`. Inconsistent; pick a policy. Lockfile-free deploys will drift.
- **S23** — No `helmet` referrer policy issue, but there is **no `trust proxy`** setting. Behind Vercel/
  a load balancer, `req.ip` will be the proxy, which silently breaks every per-IP rate limit you add —
  and it makes them bypassable by adding a header. Set `app.set('trust proxy', 1)` explicitly and
  never trust `X-Forwarded-For` beyond a known hop count.

---

## 4. Prioritisation

The dependency graph is the priority order. Foundations first, then one thin vertical slice, then
breadth. Resist building 20 modules' worth of files at once — that is exactly how the repo got to
193 empty files.

### P0 — Foundations (must exist before any endpoint)
1. Test harness: runner + script + one passing test + CI workflow.
2. `AppError` / `ApiResponse` / `asyncHandler`, with codes matching the OpenAPI `{code, message}`.
3. `requestId` + `logger`, threaded through the error handler.
4. `database/transaction.js` helper.
5. Fast-fail env validation; explicit `express.json` limit, `trust proxy`, API-shaped `helmet`,
   CORS allowlist with `credentials`.

### P1 — First vertical slice: the registration contract
`POST /signup` → `POST /verify` → `POST /organisations`, plus `GET /plans` and `GET /onboarding`.
This is what the product, the OpenAPI draft, and the entire preview frontend already assume.
It needs S2, S3, S5, S11, S12 satisfied — so it is *not* small as a whole. Slice it:
1. **Slice A** — `GET /api/subscription/plans` + plan seed. Public, read-only, no auth. Establishes the
   module pattern every other module copies. *(See §5.)*
2. **Slice B** — password hashing + account creation + challenge issue (no email yet; log the code in
   dev). Rate limit + attempt counter from day one.
3. **Slice C** — verify + SETUP session cookie + CSRF. S1 lands here.
4. **Slice D** — `POST /organisations` in a transaction, org/membership/onboarding created together.

### P2 — Sessions & access control
Login, logout, refresh, `/me`, and the five auth middlewares. Then revoke-on-reuse for refresh tokens
(the planned `refresh-token-reuse.test.js`).

### P3 — Money
M-Pesa first (Kenya revenue), card second. Requires S4 (raw body) and S17 (idempotency key choice)
*before* writing the webhook handler. Then `payment-reconciliation.job.js` and a scheduler.

### P4 — Lifecycle & platform
Subscription expiry, email service + templates, invitations, admin portal, MFA, audit UI.

### Cleanup (can be bundled anywhere, 30 minutes)
Delete `src/database/migrations/` (15 dead files), delete the three phantom module folders, pick one
test tree, fill or delete the 0-byte `docker-compose.yml` and `.gitignore`, add `.nvmrc`, add the
`prisma.seed` key, write `db:drift`.

---

## 5. Proposed first task

**`GET /api/subscription/plans` — the plan catalogue, end to end.**

Scope:

1. **Test harness** — `node:test` (built into Node 24, zero new dependencies, matches the repo's
   deliberately thin dependency set) + `supertest`, wired to `npm test`, plus one CI workflow.
2. **Envelope utils** — `AppError`, `ApiResponse`, `asyncHandler`, so the response shape matches
   `PlanSummary` in `docs/openapi.yaml` and everything after this inherits it.
3. **Module pattern** — `modules/subscription-plans/` as `plan.routes.js` → `plan.controller.js` →
   `plan.service.js` → `plan.repository.js`, with the SQL kept out of the service and the service kept
   out of the controller. This is the template for the other 16 modules.
4. **Seed** — `scripts/seed-plans.js` inserting the four plans from `shared/onboarding/plans.mjs`
   (mapping display names → `ModuleCode`), idempotent via `upsert` on `code`.
5. **Tests** — 200 with published plans only (unpublished excluded), stable field shape, empty
   catalogue, and an unpublished-only catalogue.

Why this one:

- It is genuinely small and reviewable in one sitting — the opposite of the 193-empty-files failure mode.
- It closes a real gap: `SubscriptionPlan` is empty and unreachable, and the frontend selection page
  currently reads hardcoded preview data.
- It is **public and read-only**, so it carries no auth/CSRF/OTP risk. It cannot ship a security bug.
- It forces the two structural fixes that block everything else: a test runner and an error envelope.

Open question to settle while doing it: `annualDiscountBps` and `currency` are `NOT NULL` with no
default and no value in `shared/`. Proposal: `currency: "KES"`, `annualDiscountBps: 0` with an explicit
comment — no discount is the safe default, and a real number is a pricing decision, not an engineering one.

**Alternatives, if you would rather start elsewhere:**

- **Foundations only** (P0 items 1–5, no product code). Lowest risk, zero user-visible value.
- **Signup only** (Slice B). More business value, but drags in password hashing and rate limiting, so
  it is roughly 3× the review surface.

---

## 6. Notes on Git and access

- The work branch is `arena/9144be05-stoxa`, branched from `main` at `840e750`.
  `main` has exactly **one** commit here, so the fork's history is a snapshot, not the upstream history.
- Configured author: `rrr810 <207413623+rrr810@users.noreply.github.com>`.
- **The sandbox GitHub credential can read/write `rrr810/stoxa` but cannot read
  `noircess-tech/stoxa`** — `gh api repos/noircess-tech/stoxa` returns 404 and
  `git ls-remote` returns `403 Write access to repository not granted`. Any PR to the upstream
  organisation needs that access granted before it can be opened from here.
