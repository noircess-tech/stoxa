const starterModules = ['Point of Sale', 'Inventory', 'Sales']
const growthModules = [...starterModules, 'Product', 'Procurement', 'CRM']
const businessModules = [...growthModules, 'Finance', 'Warehouse', 'SRM', 'Logistics']

export const previewPlans = [
  {
    code: 'STARTER', name: 'Starter', monthlyPriceMinor: 299900, includedUsers: 5, modules: starterModules,
    audience: 'Small businesses and retail shops', support: 'Standard',
  },
  {
    code: 'GROWTH', name: 'Growth', monthlyPriceMinor: 799900, includedUsers: 15, modules: growthModules,
    audience: 'Growing businesses', support: 'Priority',
  },
  {
    code: 'BUSINESS', name: 'Business', monthlyPriceMinor: 1999900, includedUsers: 50, modules: businessModules,
    audience: 'Established businesses', support: 'Priority',
  },
  {
    code: 'ENTERPRISE', name: 'Enterprise', monthlyPriceMinor: 3999900, includedUsers: 100,
    modules: [...businessModules, 'Human Resources', 'Project'],
    audience: 'Large organisations and corporations', support: 'Dedicated',
  },
]

export const annualDiscountPercent = 20

export function getAnnualPriceMinor(monthlyPriceMinor) {
  return Math.round(monthlyPriceMinor * 12 * (100 - annualDiscountPercent) / 100)
}

const wholeKes = new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 })
const fractionalKes = new Intl.NumberFormat('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function formatKes(minorUnits) {
  const formatter = minorUnits % 100 === 0 ? wholeKes : fractionalKes
  return 'KES ' + formatter.format(minorUnits / 100)
}
