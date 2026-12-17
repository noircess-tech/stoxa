# STOXA Sprint 01 workspace backend integration

The existing organisation dashboard URL opens the workspace after activation. The shell requires an authenticated organisation session, a completed onboarding record, and valid workspace data for the requested organisation.

## Required contracts

| Endpoint | Response used by the workspace |
| --- | --- |
| `GET /api/auth/organisation/session` | The existing active, email-verified session with `account.email`, `firstName`, `lastName`, `phoneNumber`, `organisationId`, `organisationName`, `csrfToken` and `sessionExpiresAt`. The frontend uses this to restore a session and reopen its requested workspace page. |
| `GET /api/organisations/:organisationId/onboarding` | `nextStep: "COMPLETE"` when the workspace is ready. Earlier values let the existing onboarding flow resume at the appropriate step. |
| `GET /api/organisations/:organisationId/workspace` | `organisation.id` matching the URL and a non-empty `organisation.name`. The Organisation page also renders `type`, `industry`, `countryCode`, `businessEmail` and `businessPhone` when supplied. The `subscription` object must include `planName`, `status`, `billingCycle`, integer `includedUsers` and a `moduleCodes` array. |
| `POST /api/auth/organisation/session/refresh`, `GET /api/auth/organisation/sessions`, `POST /api/auth/organisation/sessions/:id/revoke`, `POST /api/auth/organisation/logout` | Retain the existing session refresh, listing, revocation and logout contracts. Continuity and Account link to the existing session manager. Writes use the session cookie and CSRF header. |

Keep session cookies and responses compatible with the existing credentialed API client. The onboarding and workspace reads must check active membership for the organisation in the URL on every request. Return `401` for a missing or expired session. Use `403` or `404` for an inaccessible organisation according to the API’s existing disclosure policy. A transient server failure can be retried from the workspace error screen.

The activation process should expose `COMPLETE` after the membership, subscription and organisation state are ready to be read together. An ordinary paid plan supplies `ACTIVE` and `MONTHLY` or `ANNUAL`. The existing trial and complimentary frontend contracts also accept `ACTIVE_TRIAL` with `arrangement: "ENTERPRISE_TRIAL"` or `ACTIVE_COMPLIMENTARY` with `arrangement: "COMPLIMENTARY"`. These arrangements require `accessGranted: true` to display included app introductions. Complimentary billing can omit the billing cycle.

Return the authoritative module codes for the organisation’s active subscription, for example `POINT_OF_SALE`, `INVENTORY`, `SALES` and `HUMAN_RESOURCES`. Whenever real module routes are added, the server must enforce membership, subscription entitlements and any member-specific permissions for every resource and action. Workspace link visibility is a client-side reflection of the returned subscription.

The Subscription application reuses the existing billing view. Keep the existing lifecycle status and authorised billing-action payloads when available. The frontend calls `POST /api/organisations/:organisationId/subscription/actions` only for a server-advertised action it supports, using the existing CSRF and idempotency contract.

## Optional integrations

- **White-label branding.** The workspace accepts an optional top-level `branding` object with `enabled: true`, `displayName` and an HTTPS `logoUrl`. Issue it only after verifying the organisation's white-label entitlement and approving the asset. The workspace defaults to STOXA branding when the field is absent, and the image falls back to the STOXA logo if the supplied asset fails to load.
- **Cross-device personalisation.** Favourites, application layout, icon size, background and Ambient Workspace currently save in each browser by account and organisation. Synchronisation would require authenticated per-user, per-organisation preference reads and writes with server-side validation.
- **Notifications, work and collaboration.** The notification panel and My Work, Flow, Insight and Spaces pages introduce those destinations. Durable notifications, task creation, automation, reports, collaboration, and cross-device activity require capabilities and contracts from their later sprints.
