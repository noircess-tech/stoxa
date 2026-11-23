const starterModules = ['Point of Sale', 'Inventory', 'Sales']
const growthModules = [...starterModules, 'Product', 'Procurement', 'CRM']
const businessModules = [...growthModules, 'Finance', 'Warehouse', 'SRM', 'Logistics']

export const previewPlans = [
  { code: 'STARTER', name: 'Starter', monthlyPriceMinor: 299900, includedUsers: 5, modules: starterModules },
  { code: 'GROWTH', name: 'Growth', monthlyPriceMinor: 799900, includedUsers: 15, modules: growthModules },
  { code: 'BUSINESS', name: 'Business', monthlyPriceMinor: 1999900, includedUsers: 50, modules: businessModules },
  { code: 'ENTERPRISE', name: 'Enterprise', monthlyPriceMinor: 3999900, includedUsers: 100, modules: [...businessModules, 'Human Resources', 'Project'] },
]

const formatter = new Intl.NumberFormat('en-KE', { maximumFractionDigits: 2 })

export function formatKes(minorUnits) {
  return 'KES ' + formatter.format(minorUnits / 100)
}
