# STOXA Web

React JS, Tailwind CSS, and Framer Motion with Vite.

Use Tailwind utilities for new UI. Use Framer Motion for animations and respect the visitor’s reduced-motion setting.

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`. Vite forwards `/api` to the local API on port `4000`.
Set `VITE_API_URL` in `.env` when the API uses a different origin.

Run `npm run lint` to check the source and `npm run build` to build the site.

For a Vercel deployment, set `VITE_API_URL=/` and configure a rewrite from
`/api/:path*` to `https://<deployed-api-host>/api/:path*`. The same-origin
route lets browsers use the existing `SameSite=Lax` session cookie. For a
direct same-site deployment, set `VITE_API_URL` to the backend origin and
set the backend's `FRONTEND_ORIGIN` to the frontend origin. Redeploy after
updating the variable.

## Public form integration

Connect the forms to the backend API using `VITE_API_URL` or the same-origin `/api` routes.

- `POST /api/public/contact` accepts `submissionId`, `name`, `email`, `subject`, and `message` as JSON. The frontend reuses the UUID `submissionId` when retrying an unchanged message.
- `POST /api/public/waitlist` accepts `email` as JSON.
- Both forms expect a successful HTTP status and `{ "status": "received" }` before they clear the form and show confirmation. Return HTTP 400 with `{ "error": "…" }` for a validation error. Other failures keep the entered values and allow a retry.

## Design system

The Tailwind theme in `src/index.css` defines the STOXA palette and shared UI styles.

- Use `bg-canvas` for the midnight black page background and `text-heading` for ivory headings. Use `text-body` for supporting copy and `text-accent` for lavender emphasis.
- Use `public-glass` for clear tinted panels, `public-raised` for module cards, and `public-inset` for recessed surfaces.
- Use `public-action` with `public-action-primary` or `public-action-secondary` for controls. Use `section-heading` and `section-spacing` to keep sections consistent.

## Registration and legal documents

Web registration requires at least eight characters, including uppercase and lowercase letters, a number and a symbol. Password confirmation stays in the form.

The effective Terms and Conditions, Privacy Policy and Data Processing Agreement are available under `/legal/`. The service order identifies the operator and the applicable schedules. Registration asks users to accept the terms separately from the privacy notice and any optional marketing consent.

Set `VITE_API_URL` to connect to the backend team's API, or serve its `/api` routes alongside the frontend. Registration sends owner details, the password and `termsAccepted` to `POST /api/auth/organisation/signup`. Verify Email uses the challenge returned by the API and calls `POST /api/auth/organisation/email-verification/verify` or `/resend`. The backend records acceptance and controls account creation, verification email delivery and session cookies.

## Account details editing

The **Edit details** control on the Account details review and workspace Account page uses `POST /api/auth/organisation/profile`. The backend authenticates the verified account, accepts its setup or ordinary session, validates `X-CSRF-Token`, and updates the calling account’s `{ firstName, lastName, phoneNumber, username }`. Return `200` with `{ account: { firstName, lastName, email, phoneNumber, username } }` using the persisted values and the verified sign-in email. Usernames are unique and normalized to lowercase; a duplicate returns `409 USERNAME_ALREADY_REGISTERED`. Keep email changes on a separate verification flow. Return `401` or `403` for inactive or unauthorised sessions and `400` or `422` for invalid details.

The frontend keeps the existing signup, organisation draft and saved subscription while updating the profile. It displays an unavailable message when this route is absent and retains the editor until the user cancels or the backend confirms the update.

## Organisation sign-in integration

The **Username** field at `/auth/login` accepts the account username or registered email, including for legacy accounts that have not set a username. The form posts `{ username, password }` to `POST /api/auth/organisation/login` using the existing cookie-based API client; the `username` value may be an email address. The API also accepts legacy `{ email, password }` clients. On success, return HTTP `200`, set the existing HttpOnly organisation session cookie, and return `account` (including `email`, optional `username`, `firstName`, `lastName`, and `phoneNumber`), `accountStatus: "ACTIVE"`, `emailVerified: true`, and `csrfToken`. The browser retains the CSRF token in memory for authorised writes.

Return `organisationId: null` for a verified account that can register its first organisation, or an authorised `organisationId` for an existing organisation. Use `401` for invalid credentials, `403 EMAIL_NOT_VERIFIED` only after verifying the password, and `429` for rate limits. The form reports sign-in unavailable if the endpoint is missing or the response does not match this contract.

## Resume onboarding integration

`GET /api/auth/organisation/session` restores the browser session on returning to sign-in or an onboarding or workspace URL. Return `401` for a missing or expired session. A `200` response uses the same account, CSRF token and organisation fields as sign-in. Include `organisationId: null` for an account eligible to register its first organisation. An optional `organisationName` displays the name during onboarding.

For an existing organisation, the frontend reads `GET /api/organisations/{organisationId}/onboarding` and uses `nextStep`. `CHOOSE_PLAN` opens plan selection and `COMPLETE` opens the organisation dashboard. For `COMPLETE_PAYMENT` and provisioning states, include `payment: { paymentId, status }` for the latest relevant attempt. Use `payment: null` when checkout can start with no existing attempt. A pending, failed or expired attempt opens its payment status page. A confirmed attempt opens activation until onboarding reaches `COMPLETE`.

The billing page saves `planCode` and `billingCycle` using `POST /api/organisations/{organisationId}/subscription` with the session CSRF token before opening checkout. To resume, `GET` on the same route returns `{ subscription: { plan, billingCycle } }` so the frontend can restore the saved choice. The payment and subscription endpoints must resolve the caller’s organisation membership on the server.

## Password reset integration

The web flow starts at `/auth/forgot-password`. It uses four JSON POST requests under `/api/auth/organisation/password-reset`.

- `/request` accepts `{ email }` and returns `202` with `challengeId` and an ISO 8601 `expiresAt`. Return the same status and response shape for a known or unknown email. Only send a code for an eligible account. If applicable, include `Retry-After` for the resend cooldown.
- `/resend` accepts `{ challengeId }` and returns the same `202` response with the replacement challenge and expiry.
- `/verify` accepts `{ challengeId, code }` for the six-digit reset code and returns `200` with an opaque, short-lived `resetToken` and its `expiresAt`. Return `410` or `RESET_CODE_EXPIRED` for an expired challenge.
- `/complete` accepts `{ resetToken, password }` and returns `204` after changing the password. Enforce the same password policy as account creation, consume the reset token once, revoke the account’s prior sessions, and clear the session cookie. Use `410` or `RESET_TOKEN_EXPIRED` for an expired token.

Apply rate limits server-side and send `429` with `Retry-After` when applicable. The frontend holds recovery state in memory and returns the user to normal sign-in after a successful reset.

## Session management integration

Include an ISO 8601 `sessionExpiresAt` in successful email verification, login and session lookup responses. The web displays an expiry warning with a **Stay signed in** action during the last minute. It returns to sign-in when the deadline passes or an authenticated request returns `401`. After sign-in, STOXA restores the page only if it matches the account’s authorised onboarding or workspace destination, or is the account Sessions page.

Use the existing organisation HttpOnly cookie for the routes below. The web sends `X-CSRF-Token` with each POST.

- `POST /api/auth/organisation/session/refresh` renews the current session. Return `200` with `sessionExpiresAt` and the CSRF token for the resulting session. Send the resulting cookie whenever its value or expiry changes. Return `401` for an expired or revoked session.
- `POST /api/auth/organisation/logout` revokes the current session and clears its cookie. Return `204` on completion. The web also accepts `401` when the session has already ended.
- `GET /api/auth/organisation/sessions` returns `{ sessions: [...] }` scoped to the signed-in account. Each entry has `id` and `current` (true on exactly one entry), with optional `deviceName`, `createdAt`, `lastSeenAt`, and `expiresAt`. Timestamps use ISO 8601. Return public session identifiers and omit credentials and token hashes.
- `POST /api/auth/organisation/sessions/{id}/revoke` ends another session owned by the signed-in account. Return `204` on success. Validate ownership on the server and use logout to end the current session.

## Local web preview

Run `npm run dev:preview` from the frontend directory in the VS Code terminal. The browser opens `http://127.0.0.1:5173/preview`. If Vite is already running on that port, open the same link.

- **Public website** opens the landing page, information pages, contact form and sample sign-in.
- **Organisation onboarding** starts with sample details and walks through email verification, plan selection, simulated payment and activation.
- **Organisation workspace** opens a sample Growth workspace directly. Use Apps to compare included and unavailable applications.

Use **Preview menu** to switch views. The sample forms and sign-in use browser-only data. Refreshing an in-progress sample registration resets it. Workspace appearance and favourites persist in the browser. Production builds exclude the preview.

## Organisation dashboard integration

The dashboard at `/organisations/{organisationId}/dashboard` checks `GET /api/organisations/{organisationId}/onboarding` before loading workspace details. It proceeds when the backend reports `nextStep: "COMPLETE"`.

`GET /api/organisations/{organisationId}/workspace` must require an authenticated, authorised organisation session. The frontend expects an `organisation` object with `id` and `name`, plus optional `type`, `industry`, `countryCode`, `businessEmail`, and `businessPhone`. It expects a `subscription` object with `planName`, `status`, `billingCycle`, `includedUsers`, and `moduleCodes` reflecting the organisation’s assigned entitlements. When the backend returns an ISO 8601 `renewsAt`, the subscription and activation screens show that date.

## Checkout integration contract

The STOXA checkout uses the same API and requires an authorised organisation session.

- `GET /api/organisations/{organisationId}/payments/quote?planCode=STARTER&billingCycle=MONTHLY` returns `planCode`, `billingCycle`, `amountMinor`, `currency` (`KES`), and `methods` containing `{ method, available, reason? }` for the supported choices. Calculate the amount from server pricing and mark methods unavailable when the amount or merchant configuration makes them ineligible.
- `POST /api/organisations/{organisationId}/payments` accepts `planCode`, `billingCycle`, `method` (`MPESA`, `MPESA_TILL`, `PESALINK`, or `CARD`), `expectedAmountMinor`, and `idempotencyKey`. The request also sends `phoneNumber` for `MPESA` or a digit string `tillNumber` for `MPESA_TILL`. It requires `X-CSRF-Token`. Check pricing and eligibility before starting a payment. Return `409 PRICE_CHANGED` if the total differs, or `PAYMENT_METHOD_UNAVAILABLE` when a method is ineligible. Reuse the attempt for the same key and return the existing pending or confirmed attempt to prevent concurrent charges.
- `GET /api/organisations/{organisationId}/payments/{paymentId}` returns the stored attempt. The payment endpoints return `paymentId`, `method`, `amountMinor`, `currency` (`KES`), and `status` (`PENDING`, `CONFIRMED`, `FAILED`, or `EXPIRED`). They can return a customer-facing `reference`.
- For pending `PESALINK` attempts, include `bankTransfer` with `bankName`, `accountName`, `accountNumber`, `narration`, and `expiresAt` as strings. Use Paystack’s `transaction_reference` as `narration` and `account_expires_at` as `expiresAt` (ISO 8601). Keep PesaLink unavailable in the quote until enabled for the merchant. [Paystack PesaLink](https://paystack.com/docs/v2/ke/payments/channels/pesalink)
- For pending `CARD` attempts, initialise Paystack with `channels: ['card']` and include `accessCode` from `data.access_code`. STOXA opens the Paystack popup from its own payment status page and keeps the user on that page to check confirmation. Set the merchant logo under **Settings → Preferences** and the trading name under **Settings → Compliance** in Paystack. [Initialise a transaction](https://paystack.com/docs/api/transaction/#initialize) · [Paystack InlineJS](https://paystack.com/docs/v2/developer-tools/inline-js) · [Merchant preferences](https://support.paystack.com/en/articles/2131010)

Send M-PESA and M-PESA Till approval prompts through Paystack. Set the card callback and cancel return URLs to the STOXA route `/onboarding/payment/{organisationId}/{paymentId}` for the attempt. The status page reads the authenticated API after a return or refresh. Set `CONFIRMED` after server-side Paystack verification, and set `FAILED` or `EXPIRED` once retry is safe. The frontend reuses the same idempotency key if a start response is lost while checkout is open.
