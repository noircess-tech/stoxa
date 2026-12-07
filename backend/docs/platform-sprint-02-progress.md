# Existing-account invitation update

This update supersedes the earlier dedicated-email-only restriction below.

The production-only deployment bootstrap can now invite an **existing ACTIVE,
email-verified account with a password and no prior platform assignment**. It does
not grant access when the email matches. The locked service creates only a pending
assignment with `customerAccessPreserved=true`, sends the OTP/link to that existing
inbox, and requires all of the following before activating:

1. Valid unexpired invitation and single-use OTP.
2. Explicit role acceptance (`acceptPlatformRole=true`).
3. Correct current customer password (at most five guesses on the setup grant).
4. A new, different Admin Portal password, stored only on the platform assignment.

Frontend activation handles `invitation.existingAccount` by showing current-customer
password, new platform password, confirmation and acceptance controls. Customer
username/names/phone are not rewritten by activation. Existing account IDs, public
IDs, password hash, memberships, onboarding and sessions are retained. Sign in to
the Admin Portal by the existing username or email plus the PLATFORM password.

Platform password change/recovery changes only the platform credential and revokes
only platform sessions/challenges. Customer password recovery retains the platform
credential; its session revocation is restricted to the organisation portal. All
portal/session/role checks remain. Suspending a platform role does not suspend the
customer account. Suspending the underlying account still blocks both portals.
Existing dedicated platform identities remain barred from customer login/recovery.
A linked account's explicitly requested later profile edits still use the shared
account profile; activation itself never overwrites it.

Migration `20261207000000_linked_platform_invitation` adds only two assignment
columns. No customer data is migrated or deleted. Existing dedicated platform users
keep legacy credential fallback until their next platform password change/recovery;
linked assignments never fall back to the customer password for platform login.

## One production handoff

After merge, Vercel's production migration hook applies the new columns. Emmanuel
sets these Production-only settings and redeploys once:

```
PLATFORM_INITIAL_SUPER_ADMIN_EMAIL=noircess@gmail.com
PLATFORM_BOOTSTRAP_CONFIRM=INVITE_INITIAL_SUPER_ADMIN
```

The user explicitly approved this replacement recipient. No local secrets, SQL,
account deletion, new domain or replacement peppers are needed. Keep RESEND_FROM
unchanged. The recipient must satisfy the active/verified/password checks above.
An existing platform assignment still closes bootstrap: do not delete it to retry.
Check the job log AND inbox. Complete OTP/setup within 10 minutes, using the existing
customer password to prove ownership, then remove both bootstrap settings. No
invitation was sent or production setting changed during implementation.

Local regression tests cover linked bootstrap races, pre-activation denial, OTP,
explicit acceptance/current-password requirements, one-use activation, five-guess
lockout, byte-for-byte retained customer record and membership, both portal logins,
separate password recovery and suspended/unverified/passwordless identity refusal.

---

# Easier production provisioning — deployment job

No local production secrets or terminal required. After this change is merged,
Emmanuel (Vercel project owner) sets these **Production-only** environment values:

- `PLATFORM_INITIAL_SUPER_ADMIN_EMAIL`: the user-approved `waleiemmanuel822@gmail.com`
- `PLATFORM_BOOTSTRAP_CONFIRM`: `INVITE_INITIAL_SUPER_ADMIN`

Redeploy the latest production commit with those settings. The existing production
DATABASE_URL, peppers and Resend configuration are reused inside Vercel. Do not
change or generate replacement peppers. No passwords or OTPs go in environment
settings. Never put these opt-in variables on preview/development targets.

The job runs after frontend build and after the migration/client-generation install
steps. It uses the existing transaction-locked invitation service: at most one
initial assignment, no customer-account conversion, no automatic promotion or
public endpoint. Previews skip before loading backend/database modules. An ordinary
production build with neither variable also skips. A partial opt-in fails closed.

**Read the job result rather than treating Ready alone as an invitation receipt:**
- `invitation accepted by email provider`: check the approved inbox immediately;
  OTP expires in 10 minutes. Actual inbox delivery still must be confirmed.
- `bootstrap closed`: an assignment already exists; NO new mail or access change.
  Inspect that approved administrator's state. Do not delete assignments to bypass.
- Failure: deployment stops; inspect the stable error code, not credentials.

After activation, remove both bootstrap variables. Redeploying with them still
present does not issue another invitation. If an invitation expires, this job does
not silently resend/reopen bootstrap. An authorized operator must use a reviewed
resend path; if no active Super Admin exists, stop for controlled recovery.

Email is sent before final deployment promotion because Vercel has no guaranteed
post-promotion interactive job hook here. If publishing subsequently fails, the
invitation may already have been committed. The prior deployed Sprint 02 API
supports activation. Check deployment status and inbox; never assume a failed
build means no email was sent. Secrets stay inside the deployment environment.

No production settings, invitations or administrator records were changed while
implementing this job. The local CLI below remains an optional operator tool,
not a prerequisite for using the production deployment job.

---

# Platform Sprint 02 handoff

## Implementation

- Five platform roles including ORGANISATION_ADMIN. Separate immutable UUIDv7 Admin ID on PlatformRoleAssignment; never derives from ACC ID or a frontend fixture. Existing assignments backfilled by migration.
- `/api/auth/platform`: distinct HttpOnly platform cookie, active verified account and active assignment checks on every request, PLATFORM/AUTHENTICATED scope, CSRF-checked writes, one-use refresh rotation. Organisation routes reject platform tokens; customer login/recovery cannot issue credentials for platform identities.
- Invitation-only activation with expiring opaque hashed link token, HMAC-bound six-digit OTP, five-attempt ceiling, resend cooldown, one-use hashed setup grant and explicit role/email binding. Resending invalidates the old OTP. No public registration. All invitation creation checks email configuration before database mutation and fails if the provider rejects delivery. Provider acceptance is not evidence of inbox delivery.
- Recovery accepts username/email and gives generic 202 envelopes for unknown identities. Fake challenges have the same durable envelope and resend response shape. Successful recovery revokes old platform sessions and all live platform challenges. Suspended/deactivated/pending identities cannot reset. Provider failure on initial request stays generic.
- Standalone Account read/profile/password/photo operations. Username normalized and globally unique; database uniqueness conflicts map to 409. Password change verifies the current password and revokes platform sessions. Client should sign in again. Device preferences remain local.
- Photos: multipart `photo`, maximum 2 MiB, JPEG/PNG/WebP decoded server-side by sharp, 16MP pixel limit, no animated images, resized to maximum 512px and re-encoded as WebP without source metadata. Stored durably in the assignment's database row (no local filesystem dependency). Private authenticated GET serves the current administrator's photo with no-store/nosniff. Dedicated object storage may replace this for future scale.
- Super Admin directory/get/invite/resend/role/lifecycle endpoints. Self role/status changes denied. Global transaction lock and current actor re-check serialize role/status changes; last active Super Admin protected. Role changes revoke sessions/challenges. Pending invitations cannot have their bound role changed: cancel and re-invite using another dedicated address/support workflow; no silent token rebinding.
- Audit events identify responsible and target Admin IDs; lifecycle reasons saved as structured details. No credentials/codes/tokens/photos logged or stored in audit details.
- All sixteen PM catalogue IDs preserved in backend catalogue. Only PM-03 is advertised as released. Each operation separately authorized; future modules and customer organisation access have no API grant. Directory is capped at 500 (prelaunch); add pagination before exceeding this.

## OpenAPI (before frontend deployment connection)

`backend/docs/openapi/platform-sprint-02.json` is OpenAPI 3.1, describing paths, bodies, response shapes, cookie security and CSRF. Real frontend consumers were read from main `1c41413` before implementing. API routes are mounted in app.js; no frontend generator, mock sign-in or client-side privilege bypass is added.

## Owner-run initial Super Admin provisioning

DO NOT create an active role by pasting SQL. Do not share a temporary password.
After production migration/build verification, Emmanuel runs in a trusted deployment shell with backend dependencies/generated client and normal production DATABASE_URL, peppers, RESEND_API_KEY, RESEND_FROM, FRONTEND_BASE_URL:

```
PLATFORM_INITIAL_SUPER_ADMIN_EMAIL='<owner-approved dedicated email>' \
PLATFORM_BOOTSTRAP_CONFIRM=INVITE_INITIAL_SUPER_ADMIN npm run platform:bootstrap
```

This checks under the same lifecycle lock that NO platform assignment exists, creates a pending SUPER_ADMIN and sends its activation link/OTP. It prints only Admin ID. No automatic startup bootstrap, web bootstrap route or password is supplied. Bootstrap refuses if any assignment already exists; do NOT delete real assignments to bypass that safeguard. Inspect/reconcile existing approved administrators with the owner first. The initial email has not been supplied or provisioned by this implementation.

If no deployed shell is available, run the reviewed CLI from an operator-controlled environment with production connectivity and secrets provided by the deployment platform—not in chat. No production settings or provisioning is performed by this code change itself.

## Deployment

New migration: `20261204000000_platform_admin_identity`. Existing Vercel production migration hook applies it before Prisma generation and promotion. Preview skips shared database migration; do not test new schema against an unmigrated shared preview DB. Do not manually reapply SQL. PlatformChallenge and PlatformRoleAssignment have RLS; browser roles cannot query these tables. Backend requires privileged database connection as in the current architecture.

Mail configuration: RESEND_API_KEY, RESEND_FROM (verified sender), FRONTEND_BASE_URL (production HTTPS). No additional shared bootstrap credentials. Cookie is `stoxa_platform_session`, not the customer cookie. Platform APIs do not accept Bearer-token authentication. Reverse proxy must keep same-origin `/api` routing for cookies and private photos.

Challenge expiry 10 minutes, setup/reset grant expiry 10 minutes, resend cooldown 60 seconds, at most five OTP guesses per challenge. PostgreSQL-backed production IP rate limits protect login and challenge flows; per-admin rate limits protect account operations. Expired fake/real challenge rows should be purged by a future approved retention job; no cleanup cron silently deletes audit data.

## Acceptance still requiring production operator

No production migration, email, bootstrap, photo upload or payment was performed during implementation. Verify deployment SHA and migration logs after merge, then:
1. Bootstrap ONLY the explicitly approved initial identity; confirm actual inbox delivery and activation.
2. Sign in by username/email. Verify Admin ID, PM-03, cookie isolation and account data after reload.
3. Invite each authorized role, resend, reject expired/used OTP, complete setup; check no customer org is created.
4. Profile/username collision, photo upload/read, wrong/current password, re-login and recovery.
5. Super Admin list/change/suspend/reactivate/deactivate, self-protection and denied ordinary-admin operations; audit the responsible/target Admin IDs.
6. Verify scheduled modules stay unavailable and no organisation customer data is fetched.

Local test counts and remaining limitations are reported separately at handoff; isolated/mocked tests are not a funded/live-provider or production-inbox claim.

## Final local evidence

- Full backend suite: **310/310 tests, 54 suites passed** on isolated PGlite with all migrations replayed, including the new enum/identity/challenge migration.
- Added platform integration coverage: real Express handlers/database and mocked email transport, no external requests. Includes concurrent lifecycle requests, both portal directions, profile username/CSRF/photo/password, provider rejection, recovery envelopes/replay, OTP attempt ceiling/resend/expiry/role binding, activation and bootstrap refusal after any assignment exists.
- Frontend production build passed against the existing real consumers. Targeted ESLint for new platform modules/tests/bootstrap and diff checks passed.
- New-batch multi-connection PostgreSQL stress, deployed browser acceptance, initial-bootstrap success in production, actual inbox delivery and funded payment tests have NOT been performed. Earlier billing PostgreSQL results do not prove this batch's production acceptance.
- Existing dependency advisory and frontend chunk-size warnings remain separate release concerns; no claim that all prelaunch risks are cleared.
