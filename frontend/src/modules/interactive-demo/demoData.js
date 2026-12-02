import { industries } from '../landing/data/industryRegistry.js'
import { defaultCatalogue } from '../subscriptions/data/subscriptionConfiguration.js'
import { applicationRegistry } from '../workspace/applications/application.registry.js'

export { industries as demoIndustries }
export const demoCatalogue = defaultCatalogue

// These roles match the organisation role names. Their scope here belongs only to the sample organisation.
export const demoRoles = [
  { id: 'OWNER', name: 'Owner', firstName: 'Amani', lastName: 'Mwangi', grade: 5 },
  { id: 'ADMIN', name: 'Administrator', firstName: 'Wanjiku', lastName: 'Kamau', grade: 4 },
  { id: 'MANAGER', name: 'Manager', firstName: 'Maya', lastName: 'Otieno', grade: 3 },
  { id: 'STAFF', name: 'Staff', firstName: 'Sam', lastName: 'Ochieng', grade: 2 },
  { id: 'VIEWER', name: 'Viewer', firstName: 'Zuri', lastName: 'Njoroge', grade: 1 },
]

export const demoDepartments = [
  { id: 'operations', name: 'Operations', apps: ['point-of-sale', 'inventory', 'warehouse', 'logistics', 'sales', 'project'], branch: 0 },
  { id: 'sales', name: 'Sales', apps: ['sales', 'point-of-sale', 'crm', 'product', 'inventory'], branch: 1 },
  { id: 'purchasing', name: 'Purchasing', apps: ['procurement', 'srm', 'product', 'inventory', 'warehouse'], branch: 0 },
  { id: 'finance', name: 'Finance', apps: ['finance', 'sales', 'procurement', 'human-resources'], branch: 0 },
]

export const defaultPerspective = {
  industry: 'retail', plan: 'GROWTH', role: 'MANAGER', department: 'operations',
}

const organisations = {
  retail: ['Mwangaza Goods', 'Household goods', 'Central store', 'Riverside store'],
  wholesale: ['Amani Trade Supply', 'Mixed dry goods', 'Bulk buying office', 'West dispatch depot'],
  distribution: ['Juniper Distribution', 'Packed essentials', 'Central distribution centre', 'East fulfilment hub'],
  logistics: ['Tandaza Freight', 'Regional freight', 'Dispatch office', 'North transit yard'],
  manufacturing: ['Miale Fabrication', 'Cabinet fittings', 'Production site', 'Materials depot'],
  hospitality: ['Duskline Lodges', 'Breakfast supplies', 'Main lodge', 'Lakeside outlet'],
  services: ['Kijani Advisory', 'Client engagement', 'Head office', 'Client delivery office'],
  agriculture: ['Nyota Harvest Co.', 'Packed produce', 'Packing site', 'Receiving depot'],
  healthcare: ['Afiya Clinic Supply', 'Office consumables', 'Central stores', 'Annex stores'],
  education: ['Cedar Learning Centre', 'Term supplies', 'Main campus', 'West campus'],
  technology: ['Kopa Systems Studio', 'Deployment equipment', 'Main office', 'Delivery centre'],
}

const recordTypes = [
  ['procurement', 'Purchase request', 'Request stock for the next operating period.'],
  ['inventory', 'Stock receipt', 'Review received quantities against the purchase reference.'],
  ['warehouse', 'Pick list', 'Prepare the quantities reserved for dispatch.'],
  ['sales', 'Sales order', 'Confirm the order and the stock reserved for it.'],
  ['point-of-sale', 'Counter sale', 'Review the sample sale and its stock movement.'],
  ['logistics', 'Shipment review', 'Check the dispatch reference and handover details.'],
  ['finance', 'Invoice review', 'Match the charge to the order and receipt.'],
  ['srm', 'Supplier review', 'Review the supplier linked to this purchase.'],
  ['product', 'Product record', 'Maintain the catalogue details used by the order.'],
  ['crm', 'Customer follow-up', 'Review the enquiry linked to the order.'],
  ['human-resources', 'Shift cover', 'Review team availability for the scheduled work.'],
  ['project', 'Delivery milestone', 'Review the status of the scheduled handover.'],
]

const reviewerApps = new Set(['inventory', 'sales', 'point-of-sale', 'product', 'logistics', 'procurement', 'warehouse'])

export function initialRecords(industryId) {
  const [, subject] = organisations[industryId]
  return [0, 1].flatMap(branch => recordTypes.map(([applicationId, category, description], index) => ({
    id: `${industryId}-${branch}-${applicationId}`,
    applicationId,
    category,
    title: `${category} · ${subject}`,
    description,
    branch,
    reference: branch === 0 ? 'OPS-1042' : 'OPS-1043',
    status: ['inventory', 'procurement', 'logistics'].includes(applicationId) ? 'Awaiting approval' :
      index % 2 === 0 ? 'Draft' : 'Approved',
  })))
}

export function demoPerspective(selection, records) {
  const role = demoRoles.find(item => item.id === selection.role)
  const department = demoDepartments.find(item => item.id === selection.department)
  const plan = demoCatalogue.plans.find(item => item.code === selection.plan)
  const industry = industries.find(item => item.id === selection.industry)
  const [name, , primary, secondary] = organisations[industry.id]
  const branches = [primary, secondary].slice(0, plan.capacity.branches)
  const branch = department.branch < branches.length ? department.branch : 0
  const relevant = new Set([...industry.applications.map(app => app.id), 'finance', 'human-resources'])
  const applicationIds = applicationRegistry.filter(app => {
    if (app.type === 'system') return app.id !== 'subscription' || role.grade >= 3
    return plan.moduleCodes.includes(app.moduleCode) && relevant.has(app.id) && department.apps.includes(app.id) &&
      (role.grade > 1 || reviewerApps.has(app.id))
  }).map(app => app.id)
  const permitted = new Set(applicationIds)
  const visibleRecords = records.filter(record => permitted.has(record.applicationId) &&
    record.branch < branches.length && (role.grade >= 4 || record.branch === branch) &&
    (role.grade > 1 || record.status === 'Approved'))

  return {
    plan, branch, branches, scopedBranches: role.grade >= 4 ? branches : [branches[branch]], applicationIds, visibleRecords,
    canEdit: role.grade >= 2,
    canApprove: role.grade >= 3,
    account: { firstName: role.firstName, lastName: role.lastName },
    workspace: {
      organisation: { id: 'interactive-demo', name, industry: industry.label, countryCode: 'KE' },
      subscription: { planName: plan.name, status: 'ACTIVE', billingCycle: 'MONTHLY',
        includedUsers: plan.capacity.users, moduleCodes: plan.moduleCodes },
      notifications: { items: [], unreadCount: 0 },
      access: { applicationIds, roleName: role.name, departmentName: department.name,
        branchName: role.grade >= 4 && branches.length > 1 ? 'All sample branches' : branches[branch] },
    },
  }
}
