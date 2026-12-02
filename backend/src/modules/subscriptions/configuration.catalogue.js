import { createCatalogue } from './configuration-pricing.js'

// Product settings are explicit. Missing settings never silently become zero tax
// or permission to sell unreleased modules.
export function configurationCatalogue(settings = process.env) {
  const mode = settings.SUBSCRIPTION_TAX_MODE
  const rate = settings.SUBSCRIPTION_TAX_BPS == null ? null : Number(settings.SUBSCRIPTION_TAX_BPS)
  const released = (settings.SUBSCRIPTION_RELEASED_MODULES ?? '').split(',').map(x => x.trim()).filter(Boolean)
  const warehouses = settings.STARTER_INCLUDED_WAREHOUSES == null ? null : Number(settings.STARTER_INCLUDED_WAREHOUSES)
  const validTax = ['INCLUSIVE', 'EXCLUSIVE'].includes(mode) && Number.isInteger(rate) && rate >= 0 && rate <= 10000
  return createCatalogue({
    enabled: settings.SUBSCRIPTION_CONFIGURATION_ENABLED === 'true' && validTax && released.length > 0,
    released, taxMode: validTax ? mode : null, taxBps: validTax ? rate : null,
    starterWarehouses: Number.isSafeInteger(warehouses) && warehouses >= 0 ? warehouses : null,
  })
}
