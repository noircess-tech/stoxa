# Pricing and onboarding backend handoff

## Username

Accept `username` on `POST /api/auth/organisation/signup`. Apply the same 3–30 character rule as the form: ASCII letters, digits, periods, underscores and hyphens, with a letter or digit first. Trim and normalise to lowercase. Enforce case-insensitive uniqueness in PostgreSQL, including concurrent attempts, and return `409 USERNAME_ALREADY_REGISTERED` for conflicts. Keep the field nullable for existing accounts during rollout. Include it in the authenticated account response. Email remains the sign-in identifier for the current contract.

## KES 50 trial card verification

Set the Enterprise trial verification amount to `5000` KES minor units. Update the catalogue, payment quote, saved terms version, amount checks and Paystack initialisation together. Return verification mode `CHARGE` until the refund policy is confirmed. Keep historical `CHARGE_AND_REFUND` records readable and preserve the actual amount on every existing KES 3 attempt. New verification remains unavailable in the frontend until the backend quotes KES 50. The free trial subscription remains KES 0. Save the customer's consent, terms version, amount and billing cycle before opening Paystack.

Create the trial only after server verification returns a successful KES card payment and reusable authorisation. Provide a clear remedy if the card cannot be reused. Confirm refund eligibility, preservation of reusable authorisation and operational procedures with Paystack before enabling a refund feature flag. Track refund status through provider events independently of trial activation. Paystack states that its transaction processing fees are non-refundable. [Paystack refund guidance](https://support.paystack.com/en/articles/2127106)

## Payment methods and hosted checkout

- Keep the payment quote authoritative for merchant availability, amount limits and selected method. Retain existing `MPESA_ENABLED` and `PESALINK_ENABLED` configuration. Distinguish M-PESA wallet and Till availability and apply separate limits when the merchant account supports it. Use the requested minimums of 5000 minor units for card and 1000 for M-PESA. Confirm any remaining limits for the active account.
- Initialisation supports Paystack channels such as `card` and `mobile_money`. The documented provider identifiers `mpesa` and `mptill` apply to the direct Charge API. For a hosted mobile-money session, let the customer select the provider in Paystack Checkout unless Paystack confirms an official preselection option. [Transaction API](https://paystack.com/docs/api/transaction/) · [Payment channels](https://paystack.com/docs/payments/payment-channels/)
- For methods using validated hosted checkout, return `checkoutExperience: 'HOSTED'` in the per-method quote and a Paystack `checkoutUrl` in both payment initialisation and pending attempt status. Set the provider callback to the matching STOXA payment status route. Keep legacy response fields available for in-flight attempts. The frontend accepts hosted URLs only from `https://checkout.paystack.com`.
- Confirm PesaLink is enabled for the registered Kenyan merchant. Paystack documents the Charge API using `bank_transfer` for PesaLink temporary account details. Use Paystack's returned account details, transaction narration and expiry. Its documentation caps temporary account validity at 25 minutes. Verify the correct hosted flow with the merchant account before advertising hosted PesaLink. [Paystack PesaLink documentation](https://paystack.com/docs/v2/ke/payments/channels/pesalink)

## Billing and reconciliation

Associate each attempt with the organisation, owner, subscription, confirmed configuration quote, expected amount, selected method, eventual provider channel and invoice or verification record. Verify amount, currency, reference, purpose and actual channel before granting access. Validate signed webhooks, deduplicate provider events and guard against late or duplicate charges and activations. Retain verified records after sign-out.

Keep reusable card authorisation encrypted server-side and use it for renewal only with explicit consent and confirmed eligibility. Schedule renewal and trial conversion from STOXA's saved subscription and capacity amounts. For mobile money and PesaLink, generate a manual renewal invoice, notify the customer, verify the subsequent payment and apply entitlements once. Support billing history, refunds, invoice status, cancellation and payment-method changes through the existing subscription APIs. [Paystack recurring payments](https://paystack.com/docs/v2/ke/payments/recurring) · [Paystack transaction verification](https://paystack.com/docs/v2/payments/online/verify-payments)

## Revised catalogue

Serve `GET /api/subscription/configuration` with a versioned, approved public catalogue. The frontend recognises `2026-12-expansion`, using the structure in `subscriptionConfiguration.js`. Return the four plans, twelve module records and release states, six module add-ons, four capacity add-ons, tax treatment, Starter warehouse allocation and pre-order policy. Return `trialVerificationAmountMinor: 5000` once the provider charge and terms are in use. Set `enabled: true` after the catalogue and onboarding APIs are ready. The public page uses the existing catalogue until then.

## Save, review and pay

- Accept `configurationVersion` on the existing subscription-selection request and return `configurationStage` when saving or loading the selection. Supported values are `CONFIGURATION`, `REVIEW` and `PAYMENT`.
- Expose an owner-authorised `GET /api/organisations/:organisationId/subscription/configuration` to restore the draft, stage, issues and current quote. Use the same path for CSRF-protected POST. Enforce tenant scope on each operation.
- Handle `{ action: 'configure', configuration }`. Validate plan, cycle, add-on IDs, dependencies, release state, whole-number capacities and trial eligibility. Calculate prices and taxes in minor units. Save the draft and return `{ configuration: { stage: 'REVIEW', draft, issues, quote } }`. Issue a payable quote only after the required policy decisions are configured.
- Give the quote an ID, catalogue version, KES currency, expiry, arrangement, terms version, payable amount and a breakdown that includes the recurring total, base price, add-on amounts, tax, savings and module codes. Return `moduleLines` containing each selected add-on ID and amount, and `capacityLines` with the capacity key, quantity, amount and final allowance so the client can match the quote with the customer's choices. Return renewal dates when available.
- Handle `{ action: 'confirm', quoteId, termsVersion, accepted: true }`. Record consent and return `{ configuration: { stage: 'PAYMENT', quote } }` with `quote.consent.confirmedAt`. Expire or invalidate the confirmation when its configuration, pricing or terms change.
- Require `configurationQuoteId` on payment quote and initialisation for revised subscriptions. Echo it from the quote endpoint and match the confirmed amount and currency. Return `409 QUOTE_EXPIRED` or `409 QUOTE_CONFIRMATION_REQUIRED` when the owner needs to review again. Keep the trial provider quote ID separate. Preserve payment-attempt idempotency and lock configuration changes while an attempt can still settle.

## Activation and workspace

Use verified payment or trial verification to activate the subscription. Persist the final plan, billing cycle, module entitlements and capacity limits. Expose authoritative progress and workspace access through the existing onboarding and workspace APIs. Scope each organisation's workspace to its entitlements, release availability and user permissions. Handle duplicate provider events idempotently and keep the payment and activation states consistent if provisioning needs a retry.

## Notifications and audit

Reuse the existing notification service for account creation, email verification, organisation registration, payment confirmation and failure, payment method verification, subscription activation and the welcome message. Schedule trial-expiry and renewal reminders. Deduplicate notifications by event and tenant. Audit plan changes, quote confirmation, payment verification, activation, entitlement allocation and authorised internal exemptions. Keep exemptions server-side and sensitive payment or authentication values out of audit records.
