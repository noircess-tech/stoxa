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

## Local onboarding preview

Run `npm run dev` in the frontend directory from the VS Code terminal, then open `http://localhost:5173/preview/onboarding`. The sample walkthrough covers account registration, checkout, activation, and the organisation dashboard. Preview requests run in the browser and reset when you restart the walkthrough.

Keep sample data and simulated requests behind Vite's `import.meta.env.DEV` guard. Production builds exclude the preview.

## Organisation dashboard integration

The dashboard at `/organisations/{organisationId}/dashboard` checks `GET /api/organisations/{organisationId}/onboarding` before loading workspace details. It proceeds when the backend reports `nextStep: "COMPLETE"`.

`GET /api/organisations/{organisationId}/workspace` must require an authenticated, authorised organisation session. The frontend expects an `organisation` object with `id` and `name`, plus optional `type`, `industry`, `countryCode`, `businessEmail`, and `businessPhone`. It expects a `subscription` object with `planName`, `status`, `billingCycle`, `includedUsers`, and `moduleCodes` reflecting the organisation’s assigned entitlements.

## Checkout integration contract

The web checkout expects these routes on the same API:

- `POST /api/organisations/{organisationId}/payments` accepts `planCode`, `billingCycle`, `method` (`MPESA` or `CARD`), `expectedAmountMinor`, `idempotencyKey`, and `phoneNumber` for M-Pesa. It requires the organisation session and `X-CSRF-Token`. The server validates the plan and price, returns `409 PRICE_CHANGED` before initiating a payment if the expected amount differs, and reuses the existing attempt for the same key. The server must also prevent concurrent active attempts for an organisation and return the existing attempt if payment is already pending or confirmed.
- `GET /api/organisations/{organisationId}/payments/{paymentId}` returns the attempt for an authorised caller. Both endpoints return `paymentId`, `method`, `amountMinor`, `currency` (`KES`), and `status` (`PENDING`, `CONFIRMED`, or `FAILED`). A pending card payment includes a provider-generated HTTPS `checkoutUrl`. The API sets `CONFIRMED` after provider verification.

The web status page uses the GET result to display confirmation even after a refresh. Retry creates a fresh attempt only after the server reports a failure. A lost start response causes the client to resend the same idempotency key while the checkout is open.
