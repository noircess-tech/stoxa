import { annualDiscountPercent, previewPlans } from '../../../../shared/onboarding/plans.mjs'
import { paymentMethods, paymentStatuses } from '../payments/services/paymentApi.js'
import { billingCycles, getSubscriptionPrice } from '../subscriptions/utils/pricingFormatter.js'
import {
  isDirectWorkspacePreview, isSitePreview, previewCode, sampleAccount, sampleOrganisation, sampleWorkspaceId,
} from './previewConfig.js'

const authPath = '/api/auth/organisation'
const recoveryPath = authPath + '/password-reset/'
const sampleOrganisationPath = '/api/organisations/' + sampleWorkspaceId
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
let resetChallenge
let resetToken
let demoPassword = sampleAccount.password
let organisationId
let organisationDetails
let subscription
let confirmedPayment
let paymentConfirmedAt
const payments = new Map()

function paymentQuote(planCode, billingCycle) {
  const plan = plans.find(plan => plan.code === planCode)
  if (!plan || !Object.values(billingCycles).includes(billingCycle)) return null
  const { totalMinor: amountMinor } = getSubscriptionPrice(plan.monthlyPriceMinor, billingCycle, plan.annualDiscountBps)
  const tillAvailable = amountMinor >= 1000 && amountMinor <= 25_000_000
  return {
    planCode,
    billingCycle,
    currency: 'KES',
    amountMinor,
    methods: [
      { method: paymentMethods.mpesa, available: true },
      { method: paymentMethods.till, available: tillAvailable,
        reason: tillAvailable ? undefined : 'M-PESA Till accepts up to KES 250,000 per payment.' },
      { method: paymentMethods.pesalink, available: true },
      { method: paymentMethods.card, available: true },
    ],
  }
}

function newChallenge() {
  return { id: crypto.randomUUID(), expiresAt: Date.now() + 10 * 60_000 }
}

function challengeResponse({ id, expiresAt }, fields = {}) {
  return Response.json({ challengeId: id, expiresAt: new Date(expiresAt).toISOString(), ...fields }, { status: 202 })
}

function issueChallenge() {
  challenge = newChallenge()
  return challengeResponse(challenge, { nextStep: 'VERIFY_EMAIL' })
}

function sampleSession() {
  const { firstName, lastName, email, username, phoneNumber } = sampleAccount
  return Response.json({
    account: { firstName, lastName, email, username, phoneNumber },
    emailVerified: true,
    accountStatus: 'ACTIVE',
    organisationId: sampleWorkspaceId,
    organisationName: sampleOrganisation.name,
    csrfToken: 'preview-session',
  })
}

function readWorkspacePreview(path) {
  if (path === authPath + '/session') return sampleSession()
  if (path === sampleOrganisationPath + '/onboarding') {
    return Response.json({ nextStep: 'COMPLETE', payment: null })
  }
  if (path === sampleOrganisationPath + '/workspace') {
    const plan = plans.find(candidate => candidate.code === 'GROWTH')
    return Response.json({
      organisation: { id: sampleWorkspaceId, ...sampleOrganisation },
      subscription: {
        planName: plan.name,
        status: 'ACTIVE',
        billingCycle: billingCycles.monthly,
        includedUsers: plan.includedUsers,
        moduleCodes: plan.moduleCodes,
      },
    })
  }
  return Response.json({ message: 'This action is unavailable in the workspace preview.' }, { status: 404 })
}

function recoverPreviewPassword(action, data) {
  if (action === 'request' || (action === 'resend' && resetChallenge?.id === data.challengeId)) {
    resetChallenge = newChallenge()
    resetToken = null
    return challengeResponse(resetChallenge)
  }
  if (action === 'verify') {
    if (!resetChallenge || resetChallenge.expiresAt <= Date.now()) return new Response(null, { status: 410 })
    if (resetChallenge.id !== data.challengeId || data.code !== previewCode) return new Response(null, { status: 400 })
    resetToken = newChallenge()
    resetChallenge = null
    return Response.json({ resetToken: resetToken.id, expiresAt: new Date(resetToken.expiresAt).toISOString() })
  }
  if (action === 'complete') {
    if (!resetToken || resetToken.id !== data.resetToken || resetToken.expiresAt <= Date.now()) {
      return new Response(null, { status: 410 })
    }
    demoPassword = data.password
    resetToken = null
    return new Response(null, { status: 204 })
  }
  return new Response(null, { status: 400 })
}

export async function previewRequest(method, path, data) {
  if (isDirectWorkspacePreview && method === 'GET') return readWorkspacePreview(path)
  if (isDirectWorkspacePreview) return Response.json({ message: 'The workspace preview uses a sample organisation.' }, { status: 405 })

  if (isSitePreview) {
    if (method === 'GET' && path.startsWith(sampleOrganisationPath + '/')) return readWorkspacePreview(path)
    if (method === 'GET' && path === authPath + '/session') return new Response(null, { status: 401 })
    if (method === 'POST' && path === authPath + '/login') {
      return [sampleAccount.username, sampleAccount.email].includes(data.username?.toLowerCase()) && data.password === demoPassword
        ? sampleSession() : new Response(null, { status: 401 })
    }
    if (method === 'POST' && path.startsWith(recoveryPath)) {
      return recoverPreviewPassword(path.slice(recoveryPath.length), data)
    }
    if (method === 'POST' && ['/api/public/contact', '/api/public/waitlist'].includes(path)) {
      return Response.json({ status: 'received' }, { status: 202 })
    }
  }

  if (method === 'POST' && path === authPath + '/signup') {
    organisationId = undefined
    organisationDetails = undefined
    subscription = undefined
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
    subscription = undefined
    confirmedPayment = undefined
    paymentConfirmedAt = undefined
    return Response.json({
      organisationId,
      membership: { role: 'OWNER', status: 'ACTIVE' },
      onboarding: { nextStep: 'CHOOSE_PLAN' },
    }, { status: 201 })
  }
  if (method === 'GET' && path === '/api/subscription/plans') return Response.json(plans)
  if (organisationId && path === '/api/organisations/' + organisationId + '/subscription') {
    if (method === 'GET') return Response.json({ subscription: subscription ?? null })
    if (method === 'POST') {
      const quote = paymentQuote(data.planCode, data.billingCycle)
      if (!quote) return Response.json({ message: 'Select a valid plan and billing cycle.' }, { status: 400 })
      const { code, name, currency, monthlyPriceMinor, annualDiscountBps, includedUsers } = plans.find(plan => plan.code === data.planCode)
      const plan = { code, name, currency, monthlyPriceMinor, annualDiscountBps, includedUsers }
      subscription = { plan, billingCycle: data.billingCycle, status: 'PENDING_PAYMENT', totalMinor: quote.amountMinor }
      return Response.json({ organisationId, ...subscription, onboarding: { nextStep: 'COMPLETE_PAYMENT' } })
    }
  }
  if (organisationId && method === 'GET' && path === '/api/organisations/' + organisationId + '/onboarding') {
    const currentAttempt = Array.from(payments.values()).at(-1)
    const payment = currentAttempt ? { paymentId: currentAttempt.paymentId, status: currentAttempt.status } : null
    if (!paymentConfirmedAt) return Response.json({ nextStep: subscription ? 'COMPLETE_PAYMENT' : 'CHOOSE_PLAN', completedAt: null, payment })

    const elapsed = Date.now() - paymentConfirmedAt
    if (elapsed < 3000) return Response.json({ nextStep: 'COMPLETE_PAYMENT', completedAt: null, payment })
    if (elapsed < workspaceReadyAfterMs) return Response.json({ nextStep: 'ORGANISATION_PROFILE', completedAt: null, payment })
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
  if (organisationId && method === 'GET' && path.startsWith(paymentPath + '/quote?')) {
    const query = new URLSearchParams(path.slice((paymentPath + '/quote?').length))
    const quote = paymentQuote(query.get('planCode'), query.get('billingCycle'))
    return quote ? Response.json(quote) : Response.json({ message: 'Select a valid plan and billing cycle.' }, { status: 400 })
  }

  if (organisationId && method === 'POST' && path === paymentPath) {
    const paymentId = 'preview-' + data.idempotencyKey
    const existing = payments.get(paymentId) ?? Array.from(payments.values())
      .find(payment => payment.status === paymentStatuses.pending || payment.status === paymentStatuses.confirmed)
    if (existing) return Response.json(existing)

    const quote = paymentQuote(data.planCode, data.billingCycle)
    if (!quote || quote.amountMinor !== data.expectedAmountMinor) {
      return Response.json({ code: 'PRICE_CHANGED' }, { status: 409 })
    }
    if (!quote.methods.some(option => option.method === data.method && option.available)) {
      return Response.json({ code: 'PAYMENT_METHOD_UNAVAILABLE' }, { status: 422 })
    }
    if ((data.method === paymentMethods.mpesa && !/^\+254[17]\d{8}$/.test(data.phoneNumber ?? '')) ||
        (data.method === paymentMethods.till && !/^\d+$/.test(data.tillNumber ?? ''))) {
      return Response.json({ message: 'Check your payment details.' }, { status: 422 })
    }
    const payment = {
      paymentId,
      planCode: data.planCode,
      billingCycle: data.billingCycle,
      method: data.method,
      amountMinor: data.expectedAmountMinor,
      currency: 'KES',
      status: paymentStatuses.pending,
    }
    if (payment.method === paymentMethods.pesalink) {
      payment.bankTransfer = {
        bankName: 'Example Bank',
        accountName: 'STOXA Local Preview',
        accountNumber: '0000000000',
        narration: 'PREVIEW-PESALINK',
        expiresAt: new Date(Date.now() + 25 * 60_000).toISOString(),
      }
    }
    payments.set(paymentId, payment)
    return Response.json(payment, { status: 201 })
  }
  if (organisationId && method === 'GET' && path.startsWith(paymentPath + '/')) {
    const payment = payments.get(path.slice(paymentPath.length + 1))
    if (payment) return Response.json(payment)
  }
  return Response.json({ message: 'This action is unavailable in the onboarding preview.' }, { status: 404 })
}

export function finishPreviewPayment(paymentId, status) {
  const payment = payments.get(paymentId)
  if (payment?.status !== paymentStatuses.pending) return
  payment.status = status
  if (status === paymentStatuses.confirmed) {
    confirmedPayment = payment
    paymentConfirmedAt = Date.now()
  }
}
