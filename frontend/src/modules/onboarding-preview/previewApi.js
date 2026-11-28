import { annualDiscountPercent, previewPlans } from '../../../../shared/onboarding/plans.mjs'
import { previewCode } from './previewConfig.js'

const authPath = '/api/auth/organisation'
const workspaceReadyAfterMs = 7000
const plans = previewPlans.map(({ code, name, monthlyPriceMinor, includedUsers, modules }) => ({
  code,
  name,
  monthlyPriceMinor,
  includedUsers,
  currency: 'KES',
  annualDiscountBps: annualDiscountPercent * 100,
  moduleCodes: modules.map(name => name.toUpperCase().replaceAll(' ', '_')),
}))

let challenge
let organisationId
let organisationDetails
let confirmedPayment
let paymentConfirmedAt
const payments = new Map()

function issueChallenge() {
  challenge = { id: crypto.randomUUID(), expiresAt: Date.now() + 10 * 60_000 }
  return Response.json({
    challengeId: challenge.id,
    expiresAt: new Date(challenge.expiresAt).toISOString(),
    nextStep: 'VERIFY_EMAIL',
  }, { status: 202 })
}

export async function previewRequest(method, path, data) {
  if (method === 'POST' && path === authPath + '/signup') {
    organisationId = undefined
    organisationDetails = undefined
    confirmedPayment = undefined
    paymentConfirmedAt = undefined
    payments.clear()
    return issueChallenge()
  }
  if (method === 'POST' && path === authPath + '/email-verification/resend' && data.challengeId === challenge?.id) {
    return issueChallenge()
  }
  if (method === 'POST' && path === authPath + '/email-verification/verify') {
    // Give the preview time to show the verification animation.
    await new Promise(resolve => setTimeout(resolve, 500))
    if (!challenge || data.challengeId !== challenge.id || challenge.expiresAt <= Date.now() || data.code !== previewCode) {
      return Response.json({ message: 'Use the sample code shown above, or request a new code if it expired.' }, { status: 400 })
    }
    challenge = undefined
    return Response.json({
      emailVerified: true,
      accountStatus: 'ACTIVE',
      csrfToken: 'preview-session',
      nextStep: 'REGISTER_ORGANISATION',
    })
  }
  if (method === 'POST' && path === '/api/organisations') {
    organisationId = 'preview-' + crypto.randomUUID()
    organisationDetails = { ...data, id: organisationId }
    confirmedPayment = undefined
    paymentConfirmedAt = undefined
    return Response.json({
      organisationId,
      membership: { role: 'OWNER', status: 'ACTIVE' },
      onboarding: { nextStep: 'CHOOSE_PLAN' },
    }, { status: 201 })
  }
  if (method === 'GET' && path === '/api/subscription/plans') return Response.json(plans)
  if (organisationId && method === 'GET' && path === '/api/organisations/' + organisationId + '/onboarding') {
    if (!paymentConfirmedAt) return Response.json({ nextStep: 'CHOOSE_PLAN', completedAt: null })

    const elapsed = Date.now() - paymentConfirmedAt
    if (elapsed < 3000) return Response.json({ nextStep: 'COMPLETE_PAYMENT', completedAt: null })
    if (elapsed < workspaceReadyAfterMs) return Response.json({ nextStep: 'ORGANISATION_PROFILE', completedAt: null })
    return Response.json({
      nextStep: 'COMPLETE',
      completedAt: new Date(paymentConfirmedAt + workspaceReadyAfterMs).toISOString(),
    })
  }
  if (organisationId && method === 'GET' && path === '/api/organisations/' + organisationId + '/workspace') {
    const plan = plans.find(plan => plan.code === confirmedPayment?.planCode)
    if (!plan || !paymentConfirmedAt || Date.now() - paymentConfirmedAt < workspaceReadyAfterMs) {
      return Response.json({ message: 'Workspace activation is pending.' }, { status: 409 })
    }
    return Response.json({
      organisation: organisationDetails,
      subscription: {
        planName: plan.name,
        status: 'ACTIVE',
        billingCycle: confirmedPayment.billingCycle,
        includedUsers: plan.includedUsers,
        moduleCodes: plan.moduleCodes,
      },
    })
  }

  const paymentPath = '/api/organisations/' + organisationId + '/payments'
  if (organisationId && method === 'POST' && path === paymentPath) {
    const payment = {
      paymentId: 'preview-' + data.idempotencyKey,
      planCode: data.planCode,
      billingCycle: data.billingCycle,
      method: data.method,
      amountMinor: data.expectedAmountMinor,
      currency: 'KES',
      status: 'PENDING',
    }
    if (!payments.has(payment.paymentId)) payments.set(payment.paymentId, payment)
    return Response.json(payments.get(payment.paymentId), { status: 201 })
  }
  if (organisationId && method === 'GET' && path.startsWith(paymentPath + '/')) {
    const payment = payments.get(path.slice(paymentPath.length + 1))
    if (payment) return Response.json(payment)
  }
  return Response.json({ message: 'This action is unavailable in the onboarding preview.' }, { status: 404 })
}

export function finishPreviewPayment(paymentId, status) {
  const payment = payments.get(paymentId)
  if (payment?.status !== 'PENDING') return
  payment.status = status
  if (status === 'CONFIRMED') {
    confirmedPayment = payment
    paymentConfirmedAt = Date.now()
  }
}
