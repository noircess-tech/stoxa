import { previewPlans } from '../../../../../shared/onboarding/plans.mjs'
import { eligibleAddons } from '../../subscriptions/data/subscriptionConfiguration.js'
import { applicationRegistry } from '../../workspace/applications/application.registry.js'

const businessModules = new Map(applicationRegistry.filter(module => module.type === 'business').map(module => [module.id, module]))

export const industryWorkflows = [
  {
    id: 'retail', label: 'Retail & Hospitality',
    examples: [
      {
        id: 'grocery', label: 'Grocery Shop', headline: 'Keep the checkout moving and shelves stocked',
        capacity: { users: 5, branches: 1, registers: 2 },
        modules: ['point-of-sale', 'inventory', 'sales'],
        steps: [
          ['Ring up a basket', 'Record the counter sale and issue a receipt.'],
          ['Check the shelf count', 'Compare the shelf count for fast-moving goods with the branch’s stock record.'],
          ['Review the shift', 'See daily sales and flag what needs replenishing before tomorrow.'],
        ],
      },
      {
        id: 'boutique', label: 'Boutique', headline: 'Keep track of sizes, styles, and counter sales',
        capacity: { users: 6, branches: 1, registers: 1 },
        modules: ['product', 'inventory', 'point-of-sale', 'sales'],
        steps: [
          ['Set up new styles', 'Record each size and colour under the correct product code.'],
          ['Find the right size', 'Check stock before sending a customer to the fitting room.'],
          ['Review what sold', 'Compare sales by style before deciding what to reorder.'],
        ],
      },
      {
        id: 'cafe', label: 'Café', headline: 'Handle the morning rush and check what’s left',
        capacity: { users: 8, branches: 1, registers: 2 },
        modules: ['point-of-sale', 'inventory', 'sales'],
        steps: [
          ['Take an order at the counter', 'Record the drinks and pastries in the sale and issue a receipt.'],
          ['Check supplies before lunch', 'Review stock of beans, cups, and other fast-moving supplies.'],
          ['Close the shift', 'Review sales and spot where the next shift may need more stock.'],
        ],
      },
    ],
  },
  {
    id: 'wholesale', label: 'Wholesale & Distribution',
    examples: [
      {
        id: 'food-wholesaler', label: 'Food Wholesaler', headline: 'Turn a bulk order into a dispatch',
        capacity: { users: 10, branches: 1, warehouses: 1 },
        modules: ['sales', 'inventory', 'warehouse', 'product', 'procurement'],
        steps: [
          ['Capture the bulk order', 'Use the correct product codes and count the order in cartons.'],
          ['Allocate available stock', 'Check warehouse quantities and prepare the available lines for picking.'],
          ['Replenish the shortage', 'Raise a purchase order for the missing cartons and confirm the dispatch quantity.'],
        ],
      },
      {
        id: 'materials-supplier', label: 'Building Materials Supplier', headline: 'Fulfil site orders across two yards',
        capacity: { users: 17, branches: 2, warehouses: 2 },
        modules: ['sales', 'inventory', 'warehouse', 'procurement', 'srm'],
        steps: [
          ['Record the contractor’s order', 'Capture quantities by product and delivery location.'],
          ['Split the pick by yard', 'Check where the stock is held and prepare the right quantities for loading.'],
          ['Chase the remaining delivery', 'Check supplier records and the open order for any shortfall.'],
        ],
      },
    ],
  },
  {
    id: 'logistics', label: 'Transport & Logistics',
    examples: [
      {
        id: 'courier', label: 'Courier Service', headline: 'Keep deliveries and customer updates together',
        capacity: { users: 12, branches: 1 },
        modules: ['logistics', 'sales', 'crm'],
        steps: [
          ['Assign the parcel', 'Match the customer order to a shipment and delivery route.'],
          ['Flag a delayed shipment', 'Update the estimated arrival and record the customer conversation.'],
          ['Close the delivery', 'Confirm what arrived and follow up on any outstanding items.'],
        ],
      },
      {
        id: 'freight', label: 'Freight Operator', headline: 'Follow a load from the yard to delivery',
        capacity: { users: 20, branches: 2, warehouses: 1 },
        modules: ['logistics', 'warehouse', 'sales', 'crm'],
        steps: [
          ['Stage the freight', 'Match the packed items to the dispatch record before loading.'],
          ['Track an exception', 'Flag a delay or short shipment and give the customer an updated arrival estimate.'],
          ['Confirm the handover', 'Record which quantities reached the destination and review the remaining items.'],
        ],
      },
    ],
  },
  {
    id: 'manufacturing', label: 'Manufacturing',
    examples: [
      {
        id: 'food-producer', label: 'Food Producer', headline: 'Trace ingredients from receiving to finished stock',
        capacity: { users: 18, branches: 1, warehouses: 1 },
        modules: ['procurement', 'inventory', 'product', 'warehouse', 'project'],
        steps: [
          ['Receive the ingredients', 'Match incoming quantities to the purchase order and check the storage location.'],
          ['Track what goes into production', 'Record materials issued to the batch and review the production handover.'],
          ['Book the finished goods', 'Record finished quantities and move them to the dispatch area.'],
        ],
      },
      {
        id: 'furniture', label: 'Furniture Workshop', headline: 'Keep custom builds on schedule',
        capacity: { users: 12, branches: 1, warehouses: 1 },
        modules: ['project', 'procurement', 'inventory', 'warehouse', 'sales'],
        steps: [
          ['Record the commissioned job', 'Turn the order into tasks with a target handover date.'],
          ['Check timber and fittings', 'Review stock requirements and order any missing materials.'],
          ['Prepare the completed piece', 'Confirm the finished item is staged and mark the handover ready.'],
        ],
      },
    ],
  },
  {
    id: 'services', label: 'Services & Institutions',
    examples: [
      {
        id: 'consultancy', label: 'Consultancy', headline: 'Take client work from enquiry to handover',
        capacity: { users: 8 },
        modules: ['crm', 'sales', 'project'],
        steps: [
          ['Log a new enquiry', 'Record the client’s needs and assign a follow-up.'],
          ['Confirm the engagement', 'Record the agreed work and schedule milestones for the team.'],
          ['Review the next handover', 'Check outstanding tasks and update the client on progress.'],
        ],
      },
      {
        id: 'school', label: 'Private School', headline: 'Track a purchase request from approval to delivery',
        capacity: { users: 12, branches: 1 },
        modules: ['procurement', 'srm', 'finance'],
        steps: [
          ['Raise a department request', 'Record the supplies, estimated cost, and reason for the purchase.'],
          ['Route the request', 'Review the spend with the budget owner and record the approval.'],
          ['Match the supplier invoice', 'Compare the invoice with the approved order and received items.'],
        ],
      },
      {
        id: 'clinic', label: 'Clinic', headline: 'Keep clinic supplies available',
        capacity: { users: 15, branches: 1 },
        modules: ['inventory', 'procurement', 'srm', 'finance'],
        steps: [
          ['Check consumables', 'Compare essential supplies on hand with the quantity needed this week.'],
          ['Request a replenishment', 'Review the supplier and record the items, quantities, and expected cost.'],
          ['Review the expense', 'Match the supplier invoice to the order and verify the recorded amount.'],
        ],
      },
    ],
  },
]

const capacityUnits = {
  users: ['user', 'users'],
  branches: ['branch', 'branches'],
  warehouses: ['warehouse', 'warehouses'],
  registers: ['POS register', 'POS registers'],
}

export function formatCapacity(key, quantity) {
  return quantity + ' ' + capacityUnits[key][quantity === 1 ? 0 : 1]
}

export function industryStack(example) {
  return example.modules.map(id => businessModules.get(id))
}

export function recommendIndustryPlan(example, stack, catalogue) {
  const options = previewPlans.flatMap(plan => {
    if (!catalogue) {
      // The published base plans verify users and modules. Location and register limits require the expanded catalogue.
      const fits = Object.keys(example.capacity).every(key => key === 'users') &&
        plan.includedUsers >= example.capacity.users && stack.every(module => plan.modules.includes(module.name))
      return fits ? [{ plan, monthlyMinor: plan.monthlyPriceMinor, addons: [] }] : []
    }

    const published = catalogue.plans.find(item => item.code === plan.code)
    const released = new Set(catalogue.modules.filter(module => module.released).map(module => module.code))
    if (stack.some(module => !released.has(module.moduleCode))) return []

    const missing = stack.filter(module => !published.moduleCodes.includes(module.moduleCode))
    const moduleAddons = eligibleAddons(catalogue, plan.code).filter(addon => missing.some(module => module.moduleCode === addon.code))
    if (moduleAddons.length !== missing.length) return []

    const coveredModules = [...published.moduleCodes, ...moduleAddons.map(addon => addon.code)]
    const included = { ...published.capacity, warehouses: published.capacity.warehouses ?? catalogue.starterWarehouses }
    if (included.warehouses === null && coveredModules.includes('WAREHOUSE')) return []

    const addons = moduleAddons.map(addon => ({ id: addon.id, name: addon.name + ' add-on', amount: addon.monthlyPriceMinor }))
    for (const [key, needed] of Object.entries(example.capacity)) {
      const quantity = Math.max(0, needed - (included[key] ?? 0))
      if (!quantity) continue
      const addon = catalogue.capacityAddons.find(item => item.key === key)
      if (!addon || (addon.requiresModule && !coveredModules.includes(addon.requiresModule))) return []
      addons.push({ id: addon.id, name: formatCapacity(key, quantity) + ' add-on', amount: quantity * addon.monthlyPriceMinor })
    }
    const monthlyMinor = published.monthlyPriceMinor + addons.reduce((total, addon) => total + addon.amount, 0)
    return [{ plan: published, monthlyMinor, addons }]
  })

  return options.sort((left, right) => left.monthlyMinor - right.monthlyMinor ||
    left.plan.monthlyPriceMinor - right.plan.monthlyPriceMinor)[0]
}

