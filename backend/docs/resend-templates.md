# Resend authentication templates

Production owner configures published Resend templates; this change does not
create/publish templates or change production settings.

- RESEND_VERIFICATION_TEMPLATE_ID: `stoxa-email-verification` (only if this is the
  actual published alias in your Resend account).
- RESEND_PASSWORD_RESET_TEMPLATE_ID: actual published password-reset ID/alias.
  Do not use a made-up ID.
- Existing RESEND_API_KEY stays unchanged. RESEND_FROM stays authoritative;
  RESEND_FROM_EMAIL is supported only as a fallback alias.

Verification variables: FIRST_NAME, VERIFICATION_CODE, EXPIRY_MINUTES, YEAR.
Reset variables: FIRST_NAME, RESET_CODE, EXPIRY_MINUTES, YEAR.
Codes are strings so leading zeroes survive. Missing names use `there`.
Customer verification/reset and administrator reset support templates.
Administrator invitations retain their link-bearing existing email: a reset
or verification template is not safe for an invitation link.

With a template configured the request sends template + variables, NOT html/text.
Without one it retains existing HTML/text (platform reset retains its text).
A rejected template send fails normally; no second fallback email is sent.
Actual visual styling lives in Resend's published template. No live delivery or
inbox rendering is claimed by local mocked tests.
