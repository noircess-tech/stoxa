import { getJson, postJson } from '../../../services/apiClient.js'
import { previewPlans } from '../../../../../shared/onboarding/plans.mjs'
import { businessModules, capacityAddonKeys, catalogueVersion, cycles, isSubscriptionConfiguration, moduleAddonCodes } from '../data/subscriptionConfiguration.js'
import { trialVerificationAmountMinor } from './subscriptionLifecycle.js'

const availableModules = new Set(businessModules.map(module => module.code))

function safePrices(item) {
  return [item?.monthlyPriceMinor, item?.annualPriceMinor].every(amount => Number.isSafeInteger(amount) && amount > 0)
}

export function readCatalogue(data) {
  if (data?.version !== catalogueVersion || typeof data.enabled !== 'boolean' || data.currency !== 'KES') return null
  if (data.trialOffer !== undefined && (typeof data.trialOffer?.enabled !== 'boolean' ||
      !Number.isSafeInteger(data.trialOffer.durationMonths) || data.trialOffer.durationMonths < 1)) return null
  const matches = (items, expected, key) => Array.isArray(items) && items.length === expected.length &&
    expected.every(value => items.filter(received => received?.[key] === value).length === 1)
  if (!matches(data.plans, previewPlans.map(plan => plan.code), 'code') || !matches(data.modules, [...availableModules], 'code') ||
      !matches(data.moduleAddons, Object.keys(moduleAddonCodes), 'id') ||
      !matches(data.capacityAddons, Object.keys(capacityAddonKeys), 'id')) return null
  if (!data.plans.every(plan => safePrices(plan) && typeof plan.name === 'string' && Array.isArray(plan.moduleCodes) &&
      new Set(plan.moduleCodes).size === plan.moduleCodes.length && plan.moduleCodes.every(code => availableModules.has(code)) &&
      ['users', 'branches', 'warehouses', 'registers'].every(key => key === 'warehouses' && plan.capacity?.[key] === null ||
        Number.isSafeInteger(plan.capacity?.[key]) && plan.capacity[key] >= 0))) return null
  if (!data.moduleAddons.every(addon => safePrices(addon) && addon.code === moduleAddonCodes[addon.id] && Array.isArray(addon.eligible)) ||
      !data.capacityAddons.every(addon => safePrices(addon) && addon.key === capacityAddonKeys[addon.id] &&
        addon.requiresModule === (addon.key === 'warehouses' ? 'WAREHOUSE' : undefined)) ||
      !data.tax || (data.starterWarehouses !== null && (!Number.isSafeInteger(data.starterWarehouses) || data.starterWarehouses < 0))) return null
  return data
}

export async function getConfigurationCatalogue(signal) {
  const response = await getJson('/api/subscription/configuration', { signal, credentials: 'omit', cache: 'no-store' })
  if (!response.ok) return null
  return readCatalogue(await response.json().catch(() => null))
}

function quotePath(organisationId) {
  return '/api/organisations/' + encodeURIComponent(organisationId) + '/subscription/configuration'
}

function matchesQuotedSelections(breakdown, configuration) {
  if (!Array.isArray(breakdown.moduleLines) || !breakdown.moduleLines.every(line =>
      typeof line?.id === 'string' && Number.isSafeInteger(line.amountMinor) && line.amountMinor >= 0)) return false
  const moduleIds = new Set(breakdown.moduleLines.map(line => line.id))
  if (moduleIds.size !== breakdown.moduleLines.length) return false
  const quantities = Object.fromEntries(breakdown.capacityLines.filter(line => line.quantity > 0)
    .map(line => [line.key, line.quantity]))
  if (!isSubscriptionConfiguration(configuration)) return true
  return configuration.moduleAddons.length === moduleIds.size && configuration.moduleAddons.every(id => moduleIds.has(id)) &&
    Object.entries(configuration.capacity).every(([key, quantity]) => (quantities[key] ?? 0) === quantity) &&
    Object.entries(quantities).every(([key, quantity]) => configuration.capacity[key] === quantity)
}

export function validConfigurationQuote(quote, configuration) {
  const breakdown = quote?.breakdown
  const total = breakdown?.totalMinor
  return typeof quote?.id === 'string' && quote.id.length > 0 && quote.version === catalogueVersion &&
    quote.currency === 'KES' && cycles.includes(quote.breakdown?.billingCycle) && Number.isSafeInteger(total) && total > 0 &&
    breakdown.planCode === configuration?.planCode && breakdown.billingCycle === configuration?.billingCycle &&
    ['baseMinor', 'moduleMinor', 'capacityMinor', 'taxMinor', 'savingsMinor'].every(key =>
      Number.isSafeInteger(breakdown[key]) && breakdown[key] >= 0) &&
    Array.isArray(breakdown.moduleCodes) && breakdown.moduleCodes.every(code => availableModules.has(code)) &&
    Array.isArray(breakdown.capacityLines) && breakdown.capacityLines.every(line =>
      typeof line?.label === 'string' && typeof line.key === 'string' &&
      Number.isSafeInteger(line.quantity) && line.quantity >= 0 && Number.isSafeInteger(line.amountMinor) && line.amountMinor >= 0 &&
      (line.final === null || Number.isSafeInteger(line.final) && line.final >= 0)) &&
    matchesQuotedSelections(breakdown, configuration) &&
    ['PAID', 'ENTERPRISE_TRIAL'].includes(quote.arrangement) &&
    typeof quote.termsVersion === 'string' && quote.termsVersion.length > 0 &&
    Number.isSafeInteger(quote.amountDueMinor) && quote.amountDueMinor > 0 &&
    (quote.arrangement === 'PAID' ? quote.amountDueMinor === total : quote.amountDueMinor === trialVerificationAmountMinor) &&
    Number.isFinite(Date.parse(quote.expiresAt)) && Date.parse(quote.expiresAt) > Date.now()
}

async function readResponse(response) {
  const result = await response.json().catch(() => null)
  if (!response.ok || !result) {
    throw Object.assign(new Error(response.status === 404 || response.status === 501
      ? 'Subscription quote service is not available yet. Your selections are saved.'
      : typeof result?.message === 'string' ? result.message : 'We couldn’t verify a subscription quote. Try again.'),
    { status: response.status, code: result?.code })
  }
  const configuration = result.configuration
  if (!['CONFIGURATION', 'REVIEW', 'PAYMENT'].includes(configuration?.stage)) return null
  return {
    ...configuration,
    draft: isSubscriptionConfiguration(configuration.draft) ? configuration.draft : null,
    issues: Array.isArray(configuration.issues) ? configuration.issues.filter(issue => typeof issue === 'string') : [],
  }
}

export async function loadConfiguration(organisationId, signal) {
  const response = await getJson(quotePath(organisationId), { signal, sessionRequired: true, cache: 'no-store' })
  return readResponse(response)
}

export async function requestConfiguration(organisationId, csrfToken, payload, signal) {
  const response = await postJson(quotePath(organisationId), payload, { csrfToken, signal, sessionRequired: true })
  return readResponse(response)
}
