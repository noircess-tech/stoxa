import { previewPlans } from '../../../../../shared/onboarding/plans.mjs'
import { getJson, postJson } from '../../../services/apiClient.js'
import { PaymentRequestError, paymentMethodLabels, validAmount } from '../../payments/services/paymentApi.js'
import { billingCycles } from '../utils/pricingFormatter.js'
import { arrangements, billingActionLabels, enterprisePlanCode, parseTrialOffer } from './subscriptionLifecycle.js'

const planCodes = new Set(previewPlans.map(plan => plan.code))
const moduleLabels = new Map(previewPlans.flatMap(plan => (
  plan.modules.map(name => [name.toUpperCase().replaceAll(' ', '_'), name])
)))
const unavailable = 'We couldn’t load subscription plans. Try again in a moment.'

function validPlanDetails(plan) {
  return planCodes.has(plan?.code) &&
    typeof plan.name === 'string' && Boolean(plan.name.trim()) &&
    plan.currency === 'KES' &&
    Number.isSafeInteger(plan.monthlyPriceMinor) && plan.monthlyPriceMinor >= 0 &&
    Number.isInteger(plan.annualDiscountBps) && plan.annualDiscountBps >= 0 && plan.annualDiscountBps <= 10000 &&
    Number.isSafeInteger(plan.includedUsers) && plan.includedUsers >= 0
}

function validPlan(plan) {
  return validPlanDetails(plan) && Array.isArray(plan.moduleCodes) && plan.moduleCodes.every(code => moduleLabels.has(code))
}

export async function listSubscriptionPlans({ signal } = {}) {
  const response = await getJson('/api/subscription/plans', { signal, credentials: 'omit' })
  const plans = await response.json().catch(() => null)
  if (!response.ok || !Array.isArray(plans) || !plans.every(validPlan) ||
      new Set(plans.map(plan => plan.code)).size !== plans.length) {
    throw new Error(unavailable)
  }

  return plans.map(withModuleLabels)
}

function withModuleLabels(plan) {
  return { ...plan, modules: plan.moduleCodes.map(code => moduleLabels.get(code)) }
}

function subscriptionPath(organisationId) {
  return `/api/organisations/${encodeURIComponent(organisationId)}/subscription`
}

function validInvoice(invoice) {
  return typeof invoice?.id === 'string' && invoice.currency === 'KES' && validAmount(invoice.amountMinor) &&
    ['OPEN', 'PAID', 'VOID'].includes(invoice.status)
}

function validCollection(collection) {
  return typeof collection?.id === 'string' && typeof collection.invoiceId === 'string' &&
    Object.hasOwn(paymentMethodLabels, collection.method) && ['PENDING', 'PAID', 'FAILED'].includes(collection.status)
}

export async function getRenewalBilling(organisationId, signal) {
  const response = await getJson(subscriptionPath(organisationId) + '/billing', { signal, cache: 'no-store', sessionRequired: true })
  const data = await response.json().catch(() => null)
  if (!response.ok || !Array.isArray(data?.invoices) || !data.invoices.every(validInvoice) ||
      !Array.isArray(data.collections) || !data.collections.every(validCollection)) {
    throw new Error('We couldn’t load your renewal invoices. Try again.')
  }
  return data
}

export async function requestRenewalInvoice(organisationId, csrfToken) {
  const response = await postJson(subscriptionPath(organisationId) + '/invoices', {}, { csrfToken, sessionRequired: true })
  const invoice = await response.json().catch(() => null)
  if (!response.ok || !validInvoice(invoice)) throw new Error(invoice?.message ?? 'We couldn’t check renewal availability.')
  return invoice
}

export async function startRenewalPayment(organisationId, invoiceId, request, csrfToken) {
  const unknown = 'We couldn’t confirm the payment request. Check this same request before starting another payment.'
  let response
  try {
    response = await postJson(`${subscriptionPath(organisationId)}/invoices/${encodeURIComponent(invoiceId)}/pay`,
      request, { csrfToken, sessionRequired: true })
  } catch {
    throw new PaymentRequestError(unknown, { unconfirmed: true })
  }
  const result = await response.json().catch(() => null)
  if (!response.ok && response.status < 500 && response.status !== 408 && typeof result?.code === 'string') {
    throw new PaymentRequestError(result.message ?? 'We couldn’t start your renewal payment.', { code: result.code, status: response.status })
  }
  if (!response.ok || !validCollection(result) || result.invoiceId !== invoiceId || result.method !== request.method) {
    throw new PaymentRequestError(unknown, { unconfirmed: true })
  }
  return result
}

export async function checkRenewalPayment(organisationId, collection) {
  const response = await getJson(`${subscriptionPath(organisationId)}/collections/${encodeURIComponent(collection.id)}`,
    { cache: 'no-store', sessionRequired: true })
  const result = await response.json().catch(() => null)
  if (!response.ok || !validCollection(result) || result.id !== collection.id || result.invoiceId !== collection.invoiceId || result.method !== collection.method) {
    throw new Error(result?.message ?? 'We couldn’t check your renewal payment. Try again.')
  }
  return result
}

function parseSavedSelection(selection) {
  if (!validPlanDetails(selection?.plan) || !Object.values(billingCycles).includes(selection.billingCycle)) return null
  const arrangement = selection.arrangement ?? arrangements.paid
  const configurationStage = ['CONFIGURATION', 'REVIEW', 'PAYMENT'].includes(selection.configurationStage) ? selection.configurationStage : null
  if (arrangement === arrangements.paid) return { plan: selection.plan, billingCycle: selection.billingCycle, arrangement, configurationStage }
  /**
   * A saved trial selection comes back as TRIAL_PENDING, not ENTERPRISE_TRIAL.
   *
   * The server reserves ENTERPRISE_TRIAL for a trial that a verified charge has
   * actually granted. Reading only that value here would reject every genuine
   * saved selection and surface it as "we couldn't save your plan", on a save
   * that succeeded.
   */
  const trialOffer = parseTrialOffer(selection.trialOffer)
  if (arrangement !== arrangements.trialPending || selection.plan.code !== enterprisePlanCode || !trialOffer) return null
  return { plan: selection.plan, billingCycle: selection.billingCycle, arrangement, trialOffer, configurationStage }
}

export async function getEnterpriseTrialOffer(organisationId, signal) {
  const response = await getJson(subscriptionPath(organisationId) + '/trial', { signal, cache: 'no-store', sessionRequired: true })
  const result = await response.json().catch(() => null)
  if (response.ok && result?.eligible === false) {
    return { eligible: false, reason: typeof result.reason === 'string' && result.reason.trim() ? result.reason :
      'This organisation isn’t eligible for an Enterprise trial.' }
  }
  const offer = parseTrialOffer(result?.offer)
  if (!response.ok || result?.eligible !== true || !offer) {
    throw Object.assign(new Error('Enterprise trial eligibility is unavailable. You can still subscribe to Enterprise.'), { status: response.status })
  }
  return { eligible: true, offer }
}

export async function runBillingAction(organisationId, { action, idempotencyKey }, csrfToken) {
  if (!csrfToken || !Object.hasOwn(billingActionLabels, action)) throw new Error('This billing action isn’t available.')
  const response = await postJson(subscriptionPath(organisationId) + '/actions', { action, idempotencyKey },
    { csrfToken, sessionRequired: true })
  const result = await response.json().catch(() => null)
  if (!response.ok || !['ACCEPTED', 'PENDING'].includes(result?.status)) {
    throw new Error(response.status === 401 ? 'Sign in again to manage billing.' : 'We couldn’t confirm this billing request. Try again.')
  }
  let managementUrl = null
  if (typeof result.managementUrl === 'string') {
    try {
      const url = new URL(result.managementUrl)
      if (url.protocol === 'https:' && ['paystack.com', 'checkout.paystack.com'].includes(url.hostname) &&
          !url.username && !url.password && !url.port) managementUrl = url.href
    } catch {
      // Ignore unrecognised destinations.
    }
  }
  return { status: result.status, managementUrl, next: action === 'PURCHASE_PAID' ? result.next : null }
}

export async function getSavedSubscription(organisationId, signal) {
  const response = await getJson(subscriptionPath(organisationId), { signal, cache: 'no-store', sessionRequired: true })
  const result = await response.json().catch(() => null)
  if (response.ok && result?.subscription === null) return null
  const selection = parseSavedSelection(result?.subscription)
  if (!response.ok || !selection) {
    throw Object.assign(new Error('We couldn’t load your saved subscription.'), { status: response.status })
  }
  return selection
}

export async function saveSubscriptionSelection(organisationId, planCode, billingCycle, csrfToken, trialOffer, configurationVersion) {
  const unavailable = 'We couldn’t save your plan and billing cycle. Try again.'
  let response
  try {
    const body = { planCode, billingCycle, ...(configurationVersion ? { configurationVersion } : {}) }
    /**
     * The intent sent is "a trial", not a specific stored value.
     *
     * The server maps that to TRIAL_PENDING on selection and promotes it to
     * ENTERPRISE_TRIAL only on a verified charge. Sending the granted value here
     * would ask the server to mark a trial as running before payment verification --
     * the bug this whole change is undoing.
     */
    if (trialOffer) Object.assign(body, { arrangement: arrangements.trial, offerId: trialOffer.offerId })
    response = await postJson(subscriptionPath(organisationId), body, { csrfToken, sessionRequired: true })
  } catch (cause) {
    throw new Error(unavailable, { cause })
  }
  const result = await response.json().catch(() => null)
  /**
   * The trial offer is taken from the response, not from the request.
   *
   * The server is the authority on which terms were stored, so it echoes them
   * back. Reading the request's copy instead would only ever confirm that the
   * client agreed with itself.
   */
  const saved = parseSavedSelection(result)
  if (!response.ok || result?.organisationId !== organisationId || !saved || saved.plan.code !== planCode ||
      saved.billingCycle !== billingCycle ||
      (configurationVersion && !saved.configurationStage) ||
      saved.arrangement !== (trialOffer ? arrangements.trialPending : arrangements.paid) ||
      (trialOffer && saved.trialOffer?.offerId !== trialOffer.offerId)) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('Sign in again to save your subscription.')
    }
    throw new Error(unavailable)
  }
  return saved
}
