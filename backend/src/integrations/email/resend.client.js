import { env } from '../../config/env.js'

/**
 * Resend transport.
 *
 * A thin wrapper rather than the SDK: the API is one endpoint and the SDK
 * would add a dependency plus its own error types for no benefit here.
 *
 * Every non-2xx response is surfaced with Resend's own message attached,
 * because the failure modes are indistinguishable otherwise:
 *
 *   403 "You can only send testing emails to your own email address"
 *       -> the from address is onboarding@resend.dev but the recipient is not
 *          the Resend account owner. Resend returns 403 and creates NO email
 *          record, so nothing appears in the dashboard.
 *   403 "The domain is not verified"
 *       -> the from domain has not been verified in Resend.
 *   401 -> the API key is wrong or revoked.
 *   429 -> rate limited (free tier is 100/day).
 *
 * A swallowed error here means signup succeeds while the user never receives
 * a code, which presents as "the app is broken" with no clue why.
 */
const RESEND_ENDPOINT = 'https://api.resend.com/emails'
const TIMEOUT_MS = 10_000

export class EmailDeliveryError extends Error {
  constructor(message, { status, code, providerMessage } = {}) {
    super(message)
    this.name = 'EmailDeliveryError'
    this.status = status ?? null
    this.code = code ?? 'EMAIL_DELIVERY_FAILED'
    this.providerMessage = providerMessage ?? null
  }
}

function verificationHtml(code, expiresInMinutes) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:32px;background:#0f0f12;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center">
        <table role="presentation" width="100%" style="max-width:480px;background:#18181d;border-radius:16px;padding:32px;">
          <tr><td>
            <p style="margin:0 0 8px;color:#b9a8ff;font-size:13px;letter-spacing:.12em;text-transform:uppercase;">STOXA</p>
            <h1 style="margin:0 0 16px;color:#f5f3ff;font-size:22px;font-weight:600;">Verify your email</h1>
            <p style="margin:0 0 24px;color:#a7a5b4;font-size:15px;line-height:1.6;">
              Enter this code to finish creating your account.
            </p>
            <p style="margin:0 0 24px;font-size:34px;letter-spacing:.32em;font-weight:700;color:#f5f3ff;">${code}</p>
            <p style="margin:0;color:#8b8996;font-size:13px;line-height:1.6;">
              This code expires in ${expiresInMinutes} minutes and can only be used once.
              If you did not request it, you can ignore this email.
            </p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`
}

function verificationText(code, expiresInMinutes) {
  return [
    'STOXA — verify your email',
    '',
    `Your verification code is: ${code}`,
    '',
    `This code expires in ${expiresInMinutes} minutes and can only be used once.`,
    'If you did not request it, you can ignore this email.',
  ].join('\n')
}

function recoveryText(code, expiresInMinutes) {
  return [
    'STOXA — reset your password',
    '',
    `Your password reset code is: ${code}`,
    '',
    `This code expires in ${expiresInMinutes} minutes and can only be used once.`,
    'If you did not ask to reset your password, ignore this email — your password has not changed.',
  ].join('\n')
}

/**
 * The reset code.
 *
 * Separate copy from the verification mail on purpose: a person who did not
 * request a reset needs to know that ignoring it is safe, and "verify your email"
 * would read as though something had already changed.
 */
export async function sendPasswordResetCode({ to, code, expiresInMinutes, firstName }) {
  return sendEmail({
    to,
    subject: 'Your STOXA password reset code',
    text: recoveryText(code, expiresInMinutes),
    html: verificationHtml(code, expiresInMinutes).replace('Verify your email', 'Reset your password').replace('Enter this code to finish creating your account.', 'Enter this code to reset your password. Your password has not changed yet.'),
    template: codeTemplate(env.resendPasswordResetTemplateId, 'RESET_CODE', code, expiresInMinutes, firstName),
  })
}

export async function sendVerificationCode({ to, code, expiresInMinutes, firstName }) {
  return sendEmail({
    to,
    subject: 'Your STOXA verification code',
    text: verificationText(code, expiresInMinutes),
    html: verificationHtml(code, expiresInMinutes),
    template: codeTemplate(env.resendVerificationTemplateId, 'VERIFICATION_CODE', code, expiresInMinutes, firstName),
  })
}

export function codeTemplate(id, codeName, code, expiresInMinutes, firstName) {
  if (!id) return undefined
  return { id, variables: {
    FIRST_NAME: typeof firstName === 'string' && firstName.trim() ? firstName.trim() : 'there',
    [codeName]: String(code), EXPIRY_MINUTES: String(expiresInMinutes), YEAR: String(new Date().getUTCFullYear()),
  } }
}

async function sendEmail({ to, subject, text, html, template }) {
  if (!env.resendApiKey) {
    throw new EmailDeliveryError('Email delivery is not configured (RESEND_API_KEY is unset).', {
      code: 'EMAIL_NOT_CONFIGURED',
    })
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  let response
  try {
    response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.resendFrom,
        to: [to],
        subject,
        ...(template ? { template } : { text, html }),
      }),
      signal: controller.signal,
    })
  } catch (error) {
    // fetch() rejects on DNS/network failure and on our own abort.
    const reason = error?.name === 'AbortError' ? 'timed out' : 'could not be reached'
    throw new EmailDeliveryError(`Resend ${reason}.`, { code: 'EMAIL_PROVIDER_UNREACHABLE' })
  } finally {
    clearTimeout(timer)
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const providerMessage = typeof body?.message === 'string' ? body.message : `HTTP ${response.status}`

    // Map the two 403 cases to distinct codes: they need different fixes, and
    // telling them apart saves an hour of guessing.
    let code = 'EMAIL_DELIVERY_FAILED'
    if (response.status === 401) code = 'EMAIL_KEY_REJECTED'
    else if (response.status === 429) code = 'EMAIL_RATE_LIMITED'
    else if (response.status === 403) {
      code = /testing emails/i.test(providerMessage)
        ? 'EMAIL_TEST_RECIPIENT_RESTRICTED'
        : 'EMAIL_DOMAIN_NOT_VERIFIED'
    }

    throw new EmailDeliveryError(`Resend rejected the send: ${providerMessage}`, {
      status: response.status,
      code,
      providerMessage,
    })
  }

  const body = await response.json().catch(() => null)
  return { id: typeof body?.id === 'string' ? body.id : null }
}

export function sendEmailChangeNotice({to}) {
 return sendEmail({to,subject:'Your STOXA account email was changed',text:'Your STOXA account email address has changed and existing sessions have been signed out. If you did not make this change, contact STOXA support immediately.',html:'<p>Your STOXA account email address has changed and existing sessions have been signed out.</p><p>If you did not make this change, contact STOXA support immediately.</p>'})
}

export function sendEmailChangeCode({to,code,expiresInMinutes}) {
 return sendEmail({to,subject:'Verify your new STOXA email address',text:'Your STOXA email change verification code is: '+code+'\nThis code expires in '+expiresInMinutes+' minutes. If you did not request this change, ignore this message.',html:verificationHtml(code,expiresInMinutes).replace('Verify your email','Verify your new email').replace('Enter this code to finish creating your account.','Enter this code to confirm your new account email address.')})
}
