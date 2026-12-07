import { createCatalogue } from './configuration-pricing.js'
import { enterpriseTrialDurationMonths } from '../../../../shared/onboarding/trial.mjs'

// Tax is disabled until explicitly enabled. Release settings still determine
// whether expanded subscription configuration can be sold.
export function configurationCatalogue(settings = process.env) {
  const taxEnabled = settings.SUBSCRIPTION_TAX_ENABLED === 'true'
  const mode = settings.SUBSCRIPTION_TAX_MODE
  const rate = settings.SUBSCRIPTION_TAX_BPS == null ? null : Number(settings.SUBSCRIPTION_TAX_BPS)
  const released = (settings.SUBSCRIPTION_RELEASED_MODULES ?? '').split(',').map(x => x.trim()).filter(Boolean)
  const warehouses = settings.STARTER_INCLUDED_WAREHOUSES == null ? null : Number(settings.STARTER_INCLUDED_WAREHOUSES)
  const validTax = !taxEnabled || ['INCLUSIVE', 'EXCLUSIVE'].includes(mode) && Number.isInteger(rate) && rate >= 0 && rate <= 10000
  const catalogue = createCatalogue({
    enabled: settings.SUBSCRIPTION_CONFIGURATION_ENABLED === 'true' && validTax && released.length > 0,
    released, taxMode: taxEnabled ? validTax ? mode : null : 'DISABLED', taxBps: taxEnabled ? validTax ? rate : null : 0,
    starterWarehouses: Number.isSafeInteger(warehouses) && warehouses >= 0 ? warehouses : null,
  })
  return { ...catalogue, trialOffer: {
    enabled: settings.ENTERPRISE_TRIAL_ENABLED === 'true', durationMonths: enterpriseTrialDurationMonths,
  } }
}
