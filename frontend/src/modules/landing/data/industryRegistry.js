import { registrationIndustries } from '../../organisation-onboarding/data/industries.js'
import { publicApplications } from '../../workspace/applications/application.registry.js'
import { industryWorkflows } from './industryWorkflows.js'

const applications = new Map(publicApplications.map(app => [app.id, app]))
const core = ['retail', 'wholesale', 'distribution', 'logistics']
const definitions = [
  ['retail', 'Retail', 'Commerce', 'Store shelves filled with groceries',
    'Keep the shop floor and stockroom in sync.',
    'Connect counter sales with stock counts and purchase orders so each store knows what sold and what needs replenishing.',
    ['point-of-sale', 'inventory', 'procurement', 'sales'], 'shop store supermarket grocery boutique', 'grocery'],
  ['wholesale', 'Wholesale', 'Commerce', 'Bulk products stacked in a warehouse aisle',
    'Buy in bulk. Allocate stock with confidence.',
    'Keep supplier orders and stock availability together so your team can allocate inventory to large customer orders.',
    ['procurement', 'inventory', 'warehouse', 'sales'], 'wholesaler bulk supplier trade', 'food-wholesaler'],
  ['distribution', 'Distribution', 'Supply Chain', 'Warehouse staff handling a package between shelving aisles',
    'Keep orders moving between warehouse and dispatch.',
    'Coordinate stock movement, picking, dispatch, and fulfilment so the team has a clear view of where each order stands.',
    ['warehouse', 'inventory', 'logistics', 'sales'], 'distribution centre warehouse fulfilment dispatch', 'materials-supplier'],
  ['logistics', 'Logistics', 'Supply Chain', 'An industrial freight truck at a loading bay',
    'Give every shipment a clear next step.',
    'Bring delivery coordination and stock movements together so teams can plan handovers and respond when a shipment is delayed.',
    ['logistics', 'warehouse', 'inventory', 'sales'], 'transport trucking freight courier haulage', 'freight'],
  ['manufacturing', 'Manufacturing', 'Industrial', 'Production machinery arranged on a factory floor',
    'Know what’s coming in and what’s going out.',
    'Coordinate raw material purchasing, stock records, and finished-goods orders across the teams that handle them.',
    ['procurement', 'inventory', 'product', 'warehouse', 'sales'], 'factory production assembly materials', 'food-producer'],
  ['hospitality', 'Hospitality', 'Food & Hospitality', 'Hotel lobby with a reception counter',
    'Keep supplies and point-of-sale activity together.',
    'Bring outlet sales and supply purchasing into the same operational view across the locations you manage.',
    ['point-of-sale', 'inventory', 'procurement', 'sales'], 'hotel café restaurant food beverage catering', 'cafe'],
  ['services', 'Professional services', 'Services & Institutions', 'A meeting around a conference table',
    'Give client work and purchases a clear owner.',
    'Keep customer records, sales activity, purchase requests, and project work organised around your client engagements.',
    ['crm', 'sales', 'project', 'procurement'], 'agency consultancy business services professional', 'consultancy'],
  ['agriculture', 'Agriculture', 'Specialised Industries', 'Rows of lettuce inside a greenhouse',
    'Coordinate input purchases and outgoing stock.',
    'Keep supplier orders and inventory records together, then connect what’s ready to dispatch with sales and distribution.',
    ['procurement', 'inventory', 'sales', 'logistics'], 'farming grower farm agribusiness crops'],
  ['healthcare', 'Healthcare', 'Services & Institutions', 'An empty clinical examination room',
    'Make supply replenishment easier to coordinate.',
    'Use purchasing and inventory records to track operational supplies across the teams responsible for replenishment.',
    ['procurement', 'inventory', 'srm', 'finance'], 'clinic hospital health medical supplies', 'clinic'],
  ['education', 'Education', 'Services & Institutions', 'A classroom with desks beside large windows',
    'Keep purchasing records in order across departments.',
    'Give school administrators a shared view of supplier orders, received items, and the costs associated with each purchase.',
    ['procurement', 'srm', 'inventory', 'finance'], 'school institution college training', 'school'],
  ['technology', 'Technology', 'Services & Institutions', 'A computer workstation beside server racks',
    'Connect client relationships and delivery work.',
    'Keep customer conversations and sales records together, with project milestones and supplier activity linked to the work your teams manage.',
    ['crm', 'sales', 'project', 'procurement'], 'tech software IT digital'],
]

const registeredLabels = new Set(registrationIndustries.map(name => name.toLowerCase()))
const groupedRegistration = {
  wholesale: 'wholesale and distribution',
  distribution: 'wholesale and distribution',
  logistics: 'transport and logistics',
}

export const industries = definitions.flatMap(([id, label, category, alt, headline, description, appIds, aliases, exampleId]) => {
  if (!registeredLabels.has(groupedRegistration[id] ?? label.toLowerCase())) return []
  return [{
    id, label, category, alt, headline, description, aliases, core: core.includes(id),
    applications: appIds.map(appId => applications.get(appId)),
    example: industryWorkflows.flatMap(workflow => workflow.examples).find(example => example.id === exampleId),
  }]
})

export const industryCategories = ['All industries', ...new Set(industries.map(industry => industry.category))]
