import { getAnnualPriceMinor, previewPlans } from '../../../../../shared/onboarding/plans.mjs'
import { trialMonths, trialVerificationAmountMinor } from '../services/subscriptionLifecycle.js'

export const catalogueVersion = '2026-12-expansion'
export const cycles = ['MONTHLY', 'ANNUAL']
const warehouse = 'WAREHOUSE'
export const maxPaymentMinor = 2_147_483_647
export const moduleAddonCodes = {
  'MA-01': 'SRM', 'MA-02': warehouse, 'MA-03': 'CRM',
  'MA-04': 'LOGISTICS', 'MA-05': 'HUMAN_RESOURCES', 'MA-06': 'PROJECT',
}
export const capacityAddonKeys = {
  'CA-01': 'users', 'CA-02': 'branches', 'CA-03': 'warehouses', 'CA-04': 'registers',
}
export const configurableCapacityKeys = ['users', 'branches', 'registers']
const capacityKeys = new Set(Object.values(capacityAddonKeys))

export const businessModules = [
  ['PROCUREMENT', 'Procurement', 'order'],
  ['INVENTORY', 'Inventory', 'boxes'],
  ['FINANCE', 'Finance', 'wallet'],
  ['SRM', 'Supplier (SRM)', 'handshake'],
  ['PRODUCT', 'Product', 'tag'],
  [warehouse, 'Warehouse', 'warehouse'],
  ['SALES', 'Sales', 'sales-chart'],
  ['CRM', 'Customer (CRM)', 'contact-card'],
  ['POINT_OF_SALE', 'Retail POS', 'register'],
  ['LOGISTICS', 'Logistics', 'truck'],
  ['HUMAN_RESOURCES', 'Human Capital', 'team'],
  ['PROJECT', 'Project', 'project-board'],
].map(([code, name, icon]) => ({ code, name, icon }))

const core = ['PROCUREMENT', 'INVENTORY', 'FINANCE', 'PRODUCT', 'SALES', 'POINT_OF_SALE']
const growth = [...core, 'SRM', warehouse, 'CRM']
const business = [...growth, 'LOGISTICS', 'HUMAN_RESOURCES']
const planEntitlements = {
  STARTER: [core, 5, 1, null, 2, 'Build a strong operational foundation with essential business applications for small and emerging organisations.'],
  GROWTH: [growth, 25, 5, 5, 10, 'Connect more business operations and support your organisation’s growing requirements.'],
  BUSINESS: [business, 100, 20, 20, 50, 'Unify extensive operations and manage growing teams across multiple locations.'],
  ENTERPRISE: [[...business, 'PROJECT'], 250, 50, 50, 100, 'Manage complex structures and extensive operations through one connected platform.'],
}

const modulePrices = [
  ['MA-01', 100000, 1000000, 'Strengthen supplier relationships, evaluate performance and manage compliance.'],
  ['MA-02', 150000, 1500000, 'Manage receiving, storage locations, picking, packing and dispatch.'],
  ['MA-03', 100000, 1000000, 'Build customer relationships, manage opportunities and improve retention.'],
  ['MA-04', 200000, 2000000, 'Coordinate transport, deliveries, fleet operations and distribution.'],
  ['MA-05', 250000, 2500000, 'Manage your workforce, recruitment, attendance and development.'],
  ['MA-06', 150000, 1500000, 'Plan projects, allocate resources and track milestones and performance.'],
]

const capacityPrices = [
  ['CA-01', 'Additional User', 'Users', 'team', 20000, 200000, 'One additional active user.'],
  ['CA-02', 'Additional Branch', 'Branches', 'organisation', 50000, 500000, 'One additional business location.'],
  ['CA-03', 'Additional Warehouse', 'Warehouses', 'warehouse', 75000, 750000, 'One additional warehouse. Requires Warehouse access.'],
  ['CA-04', 'Additional POS Register', 'POS registers', 'register', 30000, 300000, 'One independent digital checkout station. Physical hardware is separate.'],
]

export function createCatalogue({
  released = [], starterWarehouses = null, taxMode = 'DISABLED', taxBps = 0, preorders = false, enabled = false,
} = {}) {
  const release = new Set(released)
  const modules = businessModules.map(module => ({ ...module, released: release.has(module.code) }))
  const plans = previewPlans.map(({ code, name, monthlyPriceMinor, annualDiscountBps }) => {
    const [moduleCodes, users, branches, warehouses, registers, description] = planEntitlements[code]
    return { code, name, description, currency: 'KES', monthlyPriceMinor, annualDiscountBps,
      annualPriceMinor: getAnnualPriceMinor(monthlyPriceMinor), moduleCodes, capacity: { users, branches, warehouses, registers } }
  })
  return {
    version: catalogueVersion, enabled, currency: 'KES', trialVerificationAmountMinor, plans, modules, preorders, starterWarehouses,
    tax: { mode: taxMode, rateBps: taxBps },
    trialOffer: { enabled: false, durationMonths: trialMonths },
    moduleAddons: modulePrices.map(([id, monthlyPriceMinor, annualPriceMinor, description]) => {
      const code = moduleAddonCodes[id]
      return { ...modules.find(module => module.code === code), id, description, monthlyPriceMinor, annualPriceMinor,
        eligible: plans.filter(plan => !plan.moduleCodes.includes(code)).map(plan => plan.code) }
    }),
    capacityAddons: capacityPrices.map(([id, name, label, icon, monthlyPriceMinor, annualPriceMinor, description]) => ({
      id, key: capacityAddonKeys[id], name, label, icon, monthlyPriceMinor, annualPriceMinor, description,
      ...(capacityAddonKeys[id] === 'warehouses' ? { requiresModule: warehouse } : {}),
    })),
  }
}

export function priceFor(item, cycle) {
  return cycle === 'ANNUAL' ? item.annualPriceMinor : item.monthlyPriceMinor
}

export function eligibleAddons(catalogue, planCode) {
  return catalogue.moduleAddons.filter(addon => addon.eligible.includes(planCode))
}

export function emptyConfiguration(planCode = 'STARTER', billingCycle = 'MONTHLY') {
  return { planCode, billingCycle, moduleAddons: [], capacity: {} }
}

export function isSubscriptionConfiguration(draft) {
  return previewPlans.some(plan => plan.code === draft?.planCode) && cycles.includes(draft.billingCycle) &&
    Array.isArray(draft.moduleAddons) && draft.moduleAddons.every(id => typeof id === 'string') &&
    draft.capacity != null && typeof draft.capacity === 'object' && !Array.isArray(draft.capacity) &&
    Object.entries(draft.capacity).every(([key, count]) => capacityKeys.has(key) &&
      Number.isSafeInteger(count) && count >= 0 && count <= maxPaymentMinor)
}

export function reconcileConfiguration(catalogue, configuration, planCode = configuration.planCode) {
  const plan = catalogue.plans.find(plan => plan.code === planCode)
  if (!plan) return emptyConfiguration(catalogue.plans[0]?.code, configuration.billingCycle)
  const eligible = new Set(eligibleAddons(catalogue, planCode).map(addon => addon.id))
  const moduleAddons = [...new Set(configuration.moduleAddons ?? [])].filter(id => eligible.has(id))
  const warrantsWarehouse = plan.moduleCodes.includes(warehouse) || moduleAddons.some(id =>
    catalogue.moduleAddons.some(addon => addon.id === id && addon.code === warehouse))
  const capacity = Object.fromEntries(Object.entries(configuration.capacity ?? {}).filter(([key]) =>
    catalogue.capacityAddons.some(addon => addon.key === key)))
  if (!warrantsWarehouse) delete capacity.warehouses
  return { planCode, billingCycle: cycles.includes(configuration.billingCycle) ? configuration.billingCycle : 'MONTHLY',
    moduleAddons, capacity }
}

export function calculateConfiguration(catalogue, configuration) {
  const { planCode, billingCycle, moduleAddons, capacity } = configuration ?? {}
  const plan = catalogue.plans.find(candidate => candidate.code === planCode)
  if (!plan || !cycles.includes(billingCycle) || !Array.isArray(moduleAddons) ||
      moduleAddons.length > catalogue.moduleAddons.length || !capacity || typeof capacity !== 'object' || Array.isArray(capacity)) {
    return { issues: ['Choose a valid plan and billing cycle.'] }
  }

  const issues = []
  const gates = []
  const allowed = eligibleAddons(catalogue, planCode)
  const unique = new Set(moduleAddons)
  if (unique.size !== moduleAddons.length) issues.push('A business module can only be added once.')
  if ([...unique].some(id => !allowed.some(addon => addon.id === id))) issues.push('Remove modules already included in your plan or unavailable for it.')
  const purchased = allowed.filter(addon => unique.has(addon.id))
  const moduleCodes = [...plan.moduleCodes, ...purchased.map(addon => addon.code)]
  const canUseWarehouse = moduleCodes.includes(warehouse)
  const included = { ...plan.capacity }
  if (canUseWarehouse && included.warehouses === null) included.warehouses = catalogue.starterWarehouses
  if (canUseWarehouse && included.warehouses === null) gates.push('The Starter warehouse allocation needs approval.')

  if (Object.keys(capacity).some(key => !catalogue.capacityAddons.some(addon => addon.key === key))) {
    issues.push('Only users, branches, warehouses and POS registers can be added.')
  }
  const capacityLines = catalogue.capacityAddons.map(addon => {
    const raw = Object.hasOwn(capacity, addon.key) ? capacity[addon.key] : 0
    const valid = Number.isSafeInteger(raw) && raw >= 0 && raw <= maxPaymentMinor
    if (!valid) issues.push(addon.label + ' must be a non-negative whole number.')
    const quantity = valid ? raw : 0
    if (quantity && addon.requiresModule && !canUseWarehouse) issues.push('Additional warehouses require the Warehouse Module.')
    const unitMinor = priceFor(addon, billingCycle)
    return { ...addon, quantity, unitMinor, amountMinor: quantity * unitMinor, included: included[addon.key],
      final: included[addon.key] === null ? null : included[addon.key] + quantity }
  })

  const moduleLines = purchased.map(addon => ({ ...addon, amountMinor: priceFor(addon, billingCycle) }))
  const baseMinor = priceFor(plan, billingCycle)
  const moduleMinor = moduleLines.reduce((sum, line) => sum + line.amountMinor, 0)
  const capacityMinor = capacityLines.reduce((sum, line) => sum + line.amountMinor, 0)
  const subtotalMinor = baseMinor + moduleMinor + capacityMinor
  const rate = catalogue.tax?.rateBps
  const taxMode = catalogue.tax?.mode
  const taxDisabled = taxMode === 'DISABLED' && rate === 0
  const hasTax = ['INCLUSIVE', 'EXCLUSIVE'].includes(taxMode) && Number.isInteger(rate) && rate >= 0 && rate <= 10000
  if (!taxDisabled && !hasTax) gates.push('Tax treatment needs approval before payment.')
  const taxMinor = taxDisabled ? 0 : !hasTax ? null : taxMode === 'INCLUSIVE'
    ? Math.round(subtotalMinor * rate / (10000 + rate)) : Math.round(subtotalMinor * rate / 10000)
  const totalMinor = subtotalMinor + (taxMode === 'EXCLUSIVE' ? taxMinor ?? 0 : 0)
  if (!Number.isSafeInteger(totalMinor) || totalMinor > maxPaymentMinor) issues.push('The total exceeds the checkout limit.')
  const release = new Set(catalogue.modules.filter(module => module.released).map(module => module.code))
  if (!catalogue.preorders && moduleCodes.some(code => !release.has(code))) gates.push('Forthcoming modules require an approved pre-order before checkout.')
  const monthlyMinor = plan.monthlyPriceMinor + purchased.reduce((sum, addon) => sum + addon.monthlyPriceMinor, 0) +
    capacityLines.reduce((sum, line) => sum + line.quantity * line.monthlyPriceMinor, 0)

  return { planCode, billingCycle, includedModuleCodes: plan.moduleCodes, moduleCodes, moduleLines, capacityLines,
    capacity: Object.fromEntries(capacityLines.map(line => [line.key, line.final])),
    baseMinor, moduleMinor, capacityMinor, subtotalMinor, taxMinor, totalMinor,
    savingsMinor: billingCycle === 'ANNUAL' ? monthlyMinor * 12 - subtotalMinor : 0, issues, gates }
}

export const defaultCatalogue = createCatalogue()
