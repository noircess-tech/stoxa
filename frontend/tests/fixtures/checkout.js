import { setTimeout as wait } from 'node:timers/promises'
import { URL } from 'node:url'
import { previewPlans } from '../../../shared/onboarding/plans.mjs'
import { enterpriseTrialDurationMonths, trialVerificationAmountMinor } from '../../../shared/onboarding/trial.mjs'
import { createCatalogue } from '../../src/modules/subscriptions/data/subscriptionConfiguration.js'

export const organisationId = 'test-organisation'
export const trialVerification = { mode: 'CHARGE_AND_REFUND', amountMinor: trialVerificationAmountMinor }
const plans = previewPlans.map(({ modules, ...plan }) => ({
  ...plan, currency: 'KES', annualDiscountBps: 2000,
  moduleCodes: modules.map(name => name.toUpperCase().replaceAll(' ', '_')),
}))

export const offer = {
  offerId: 'enterprise-one-month-trial',
  planCode: 'ENTERPRISE', currency: 'KES', durationMonths: enterpriseTrialDurationMonths, discountBps: 10000, subscriptionAmountMinor: 0,
  terms: {
    version: 'trial-terms-test',
    trial: 'One calendar month per eligible organisation.',
    renewal: 'An eligible card may renew automatically when authorised. Other methods require a new payment at renewal.',
    cancellation: 'You may cancel before the trial ends.',
  },
}
const account = { email: 'owner@example.test', username: 'test.owner', firstName: 'Test', phoneNumber: '+254712345678' }
const organisation = { id: organisationId, name: 'Test organisation' }

function standardTotal(planCode, cycle) {
  const plan = plans.find(plan => plan.code === planCode)
  return cycle === 'ANNUAL' ? Math.round(plan.monthlyPriceMinor * 12 * 0.8) : plan.monthlyPriceMinor
}

export function savedSelection(planCode = 'ENTERPRISE', billingCycle = 'MONTHLY', trial = false) {
  return {
    plan: plans.find(plan => plan.code === planCode),
    billingCycle,
    arrangement: trial ? 'TRIAL_PENDING' : 'PAID',
    ...(trial ? { trialOffer: offer } : {}),
  }
}

export async function mockCheckout(page, options = {}) {
  const state = {
    eligible: true, trialFeatureEnabled: true, verificationSupported: true, verification: trialVerification, signedOut: false, step: 'CHOOSE_PLAN', selection: null,
    attempt: null, activation: null, subscription: null, starts: [], actions: [], statusReads: 0,
    delayStart: 0, immediateStatusReads: 0, rejectStart: false, ...options,
  }
  const internalOrganisationId = state.organisationId ?? organisationId
  const orgPath = '/api/organisations/' + internalOrganisationId
  const sessionAccount = { ...account, ...(state.accountPublicId ? { publicId: state.accountPublicId } : {}) }
  const workspaceOrganisation = {
    ...organisation, id: internalOrganisationId,
    ...(state.organisationPublicId ? { publicId: state.organisationPublicId } : {}),
    ...(state.tenantId ? { tenantId: state.tenantId } : {}),
  }
  const baseOrigin = 'http://127.0.0.1:5181'
  await page.route('**/*', async route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin !== baseOrigin) return route.abort()
    const path = url.pathname
    if (/@paystack_inline-js\.js$/.test(path)) {
      return route.fulfill({
        contentType: 'text/javascript',
        body: `export default class StubPaystack {
          resumeTransaction(accessCode, callbacks) {
            globalThis.testPaystack = { accessCode, ...callbacks }
            return { id: 'local-popup' }
          }
          cancelTransaction() {}
        }`,
      })
    }
    if (!path.startsWith('/api/')) return route.continue()

    const method = request.method()
    const payload = method === 'POST' ? request.postDataJSON() : null
    const json = (body, status = 200) => route.fulfill({ json: body, status })
    if (path === '/api/auth/organisation/session' || path === '/api/auth/organisation/login') {
      if (state.signedOut) return json({ code: 'UNAUTHENTICATED' }, 401)
      return json({
        account: sessionAccount, csrfToken: 'test-csrf', emailVerified: true, accountStatus: 'ACTIVE',
        organisationId: internalOrganisationId, organisationName: organisation.name,
        ...(state.organisationPublicId ? { organisationPublicId: state.organisationPublicId } : {}),
        ...(state.tenantId ? { tenantId: state.tenantId } : {}),
        ...(state.membershipPublicId ? { publicId: state.membershipPublicId } : {}),
        sessionKind: state.step === 'COMPLETE' ? 'AUTHENTICATED' : 'SETUP',
        sessionExpiresAt: new Date(Date.now() + 1800000).toISOString(),
      })
    }
    if (path === '/api/auth/organisation/memberships') return json({ memberships: state.step === 'COMPLETE' ? [{ organisation: workspaceOrganisation, publicId: state.membershipPublicId, role: 'OWNER', status: 'ACTIVE', workspaceAvailable: true }] : [] })
    if (path === '/api/subscription/plans') return json(plans)
    if (path === '/api/subscription/configuration') return json({ ...createCatalogue(), trialOffer: {
      enabled: state.trialFeatureEnabled, durationMonths: enterpriseTrialDurationMonths,
    } })
    if (path === orgPath + '/onboarding') {
      return json({ nextStep: state.step, payment: state.attempt, activation: state.activation })
    }
    if (path === orgPath + '/subscription/trial') {
      if (state.eligible === null) return json({ code: 'NOT_FOUND' }, 404)
      return json(state.eligible ? { eligible: true, offer } : { eligible: false, reason: 'A trial was previously used.' })
    }
    if (path === orgPath + '/subscription') {
      if (method === 'GET') return json({ subscription: state.selection })
      state.selection = savedSelection(payload.planCode, payload.billingCycle, payload.arrangement === 'ENTERPRISE_TRIAL')
      state.step = 'COMPLETE_PAYMENT'
      return json({ organisationId: internalOrganisationId, ...state.selection })
    }
    if (path === orgPath + '/payments/quote') {
      const { plan: { code: planCode }, billingCycle } = state.selection
      const total = standardTotal(planCode, billingCycle)
      const trial = url.searchParams.get('arrangement') === 'ENTERPRISE_TRIAL'
      return json({
        planCode, billingCycle, currency: 'KES', amountMinor: trial ? state.verification.amountMinor : total,
        methods: trial ? (state.trialMethods ?? ['CARD', 'MPESA', 'MPESA_TILL', 'PESALINK'].map(method => ({
          method, available: state.verificationSupported,
        }))) : (state.paidMethods ?? [{ method: 'CARD', available: true }]),
        ...(trial ? {
          arrangement: 'ENTERPRISE_TRIAL', quoteId: 'quoted-trial',
          trial: {
            offer, recurringAmountMinor: total, firstBillingAt: '2027-05-04T07:00:00.000Z',
            verification: state.verificationSupported ? state.verification :
              { mode: 'UNAVAILABLE', amountMinor: null },
          },
        } : {}),
      })
    }
    if (path === orgPath + '/payments' && method === 'POST') {
      state.starts.push(payload)
      if (state.rejectStart) return json({ code: 'PAYMENT_NOT_STARTED', message: 'Paystack declined checkout initialization.' }, 409)
      if (state.delayStart) await wait(state.delayStart)
      const trial = payload.arrangement === 'ENTERPRISE_TRIAL'
      state.attempt = {
        paymentId: 'attempt-' + state.starts.length, amountMinor: payload.expectedAmountMinor,
        currency: 'KES', status: 'PENDING', method: payload.method,
        accessCode: payload.method === 'CARD' ? 'local-inline-checkout-code' : null,
        checkoutUrl: state.hostedCheckoutUrl,
        ...(payload.method === 'PESALINK' ? { bankTransfer: {
          bankName: 'Test Bank', accountName: 'STOXA Verification', accountNumber: '1234567890',
          narration: 'TRIAL-VERIFY', expiresAt: new Date(Date.now() + 25 * 60_000).toISOString(),
        } } : {}),
        ...(trial ? {
          arrangement: 'ENTERPRISE_TRIAL', retryAllowed: false,
          trial: {
            verificationStatus: payload.method === 'CARD' ? 'AWAITING_CHECKOUT' : 'PENDING',
            activationStatus: 'NOT_STARTED', organisationStatus: 'NOT_STARTED',
            verificationMode: trialVerification.mode, verificationAmountMinor: trialVerification.amountMinor,
          },
        } : {}),
      }
      return json(state.attempt, 201)
    }
    if (path === orgPath + '/payments/' + state.attempt?.paymentId) {
      state.statusReads += 1
      if (url.searchParams.get('check') === 'now') state.immediateStatusReads += 1
      return json(state.attempt)
    }
    if (path === orgPath + '/workspace') return json({ organisation: workspaceOrganisation, subscription: state.subscription })
    if (path === orgPath + '/subscription/actions') {
      state.actions.push(payload)
      return json({ status: 'ACCEPTED' })
    }
    return json({ code: 'NOT_FOUND' }, 404)
  })
  return state
}
