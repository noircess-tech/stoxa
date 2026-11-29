# STOXA — Enterprise Pack Trial and Payment Navigation Implementation

## Summary

The web frontend now prepares a five-calendar-month Enterprise trial within the existing paid Enterprise plan. The plan selector has **Start Free Trial** and **Subscribe Now** actions. Starter, Growth, Business and immediate Enterprise purchases retain the existing catalogue and payment contract. The trial action checks backend eligibility before saving a selection. The selected billing cycle, offer version and arrangement are restored through the same subscription and onboarding state as existing purchases.

The trial summary displays the KES 0.00 subscription fee, 100% discount, selected cycle, existing rate after the trial, payment verification requirement and backend-provided terms. It displays start, expiry and first scheduled billing dates when confirmed. Recurring billing consent starts unchecked and binds to the quote and terms version. A change to the quote requires consent again. The trial checkout uses **Verify Payment Method & Activate Free Trial** when the backend supplies a supported verification option.

## Returning to earlier onboarding steps

Click the circled checkmark beside a completed step to revisit it. This includes Payment from the Payment Status page and Payment status from Activation. You can also use the browser’s Back control. Account and verified email details can be reviewed without recreating either. Organisation details stay editable before submission and open as a review afterward. Checkout retrieves the saved selection and existing attempt before exposing payment controls.

- **Pending, processing or awaiting verification** opens a review of the same payment. The customer can check again or return to Payment Status.
- **Failed, expired or cancelled** presents retry only after the latest backend status allows it. The submit handler rechecks the attempt immediately before initialization. Trial and cancelled attempts require explicit backend retry permission.
- **Verified** opens a review of the existing checkout with a route to Organisation Activation. There is no new payment action.
- **Refresh and browser Back** keep the payment attached. The frontend restores the subscription from the authenticated session and reloads the payment by its owned reference. It keeps only opaque attempt and idempotency identifiers in browser session storage.
- **Unknown or unavailable status** keeps new payment initiation locked. The existing Paystack popup is reused for confirmed checkout material. Opening, cancellation and completion callbacks trigger UI recovery or status checks. Backend confirmation governs success.

## Integration and lifecycle

`subscriptionApi.js` checks the offer through `GET /api/organisations/{id}/subscription/trial`, saves the arrangement using the existing subscription route, and uses the existing cookie and CSRF client. `paymentApi.js` extends the quote, initialization and status contracts with explicit trial fields while keeping positive amounts for paid checkout. `workspaceApi.js` and the existing dashboard consume trial, paid and complimentary arrangements, billing details, notices, and server-advertised actions. The authenticated complimentary activation route opens only with backend-approved grant information and never initiates a payment.

The frontend prepares processing, pending, failed, cancelled, verified, activation and refund states. It can render optional trial and complimentary dates, upcoming billing, renewal and verification status, billing history and backend-delivered notices. Billing actions are exposed by server capability and confirmed from the account page. A Paystack management link appears only for an approved HTTPS hostname returned by the backend. Seat and module display uses existing entitlements and backend access status. Effective authorization for business operations remains a backend responsibility.

The admin folders in the repository contain empty placeholders. The work keeps the existing application structure and records the administration contracts in the backend handoff.

## File changes

Paths are relative to `frontend/`.

- **Routes and state** — Updated `src/App.jsx`, `src/constants/routePaths.js`, `src/context/SubscriptionContext.jsx`, `src/modules/sessions/guards/OnboardingRoute.jsx` and `src/modules/organisation-onboarding/services/onboardingResume.js`. Added the protected complimentary activation route and retained the existing payment-status, activation and account URLs.
- **Plan selection and billing** — Updated `src/modules/subscriptions/hooks/useSelectSubscription.js`, `pages/SubscriptionSelectionPage.jsx`, `pages/BillingCycleSelection.jsx`, `pages/SubscriptionReviewPage.jsx`, `components/SubscriptionSummary.jsx`, and `services/subscriptionApi.js` within the subscription module. Added `services/subscriptionLifecycle.js` for arrangement and lifecycle contracts.
- **Payments** — Updated `src/modules/payments/services/paymentApi.js`, `hooks/useCheckout.js`, `hooks/usePaymentStatus.js`, `pages/CheckoutPage.jsx`, `pages/PaymentProcessingPage.jsx`, `pages/PaymentPendingPage.jsx`, `pages/PaymentFailedPage.jsx`, `components/PaymentStatusIndicator.jsx` and `components/CardCheckoutLauncher.jsx`. Added `components/TrialCheckoutForm.jsx`, `components/TrialPaymentSummary.jsx` and `components/TrialPaymentMilestones.jsx`.
- **Activation and workspace** — Updated `src/modules/activation/hooks/useActivationStatus.js`, `pages/OnboardingStatusPage.jsx`, `components/SubscriptionDetailsCard.jsx` and `components/EntitlementsSummary.jsx`. Added `pages/ComplimentaryActivationPage.jsx`. Updated `src/modules/organisation-dashboard/services/workspaceApi.js` and `pages/OrganisationDashboard.jsx`.
- **Account billing** — Updated `src/modules/subscriptions/pages/SubscriptionDetailsPage.jsx`, `components/SubscriptionStatus.jsx` and `hooks/useSubscriptionDetails.js`. Added `components/BillingDetails.jsx`.
- **Tests** — Updated `package.json` and `package-lock.json` to run Playwright. Added `playwright.config.js`, `tests/fixtures/checkout.js` and `tests/trial-checkout.spec.js`. The fixtures intercept all API and popup traffic in a dedicated local test browser. Test responses never enter the application build.
- **Engineering handoff** — Added this implementation report and [the backend requirements](backend-enterprise-trial-requirements.md).

## Verification and production readiness

The test suite uses local browser fixtures for eligibility, quote, billing and Paystack callback states. It covers trial and paid Enterprise, Starter checkout, annual pricing, consent, repeat submission, popup cancel and success, terminal payment states, activation, mobile keyboard navigation, refresh, unauthorized access, complimentary access and trial expiry and conversion presentation.

The existing project has ESLint and a Vite build. It has no separate type-check command. No real payment was initiated and no production settings were changed. All project edits are under `frontend/`.

The normal hosted Paystack transaction path has a **KES 3.00 minimum**. Paystack describes a separate raw-card zero-charge verification flow, which is outside the existing STOXA popup design. Hosted zero-charge verification for this Kenyan merchant still requires confirmation from Paystack. The KES 3.00 verification-and-refund alternative requires explicit approval. Trial verification stays unavailable until the backend can supply a supported checkout and independent verification. [Currency minimums](https://paystack.com/docs/v2/api/supported-currencies) · [Card verification](https://paystack.com/docs/payments/charge-card/#card-verification)

The backend handoff specifies the existing contracts, eligibility, quoting, retry reconciliation, activation, complimentary authorization, billing dates and lifecycle, refund handling, scheduled billing, notifications and production gates. The trial and complimentary flows are frontend integrations awaiting backend support. Navigation back into paid checkout uses the existing onboarding and payment status reads and still depends on the backend enforcing retry and duplicate-charge protections.

### Final local verification

- `npm run lint` passed.
- `npm run build` passed. Vite reported the existing warning for a main chunk larger than 500 kB. The built application contains the trial UI and excludes the local preview payment controls and the test popup fixture. The release retains the forced status check and rejection handling introduced by the intervening paid-checkout updates.
- `npm test` passed all **15 Playwright tests** using Edge with `STOXA_TEST_BROWSER=msedge`. Playwright’s bundled Chromium is also supported after installing it with `npx playwright install chromium`.
- `git diff --check` passed. The changed files are scoped to `frontend/`.
