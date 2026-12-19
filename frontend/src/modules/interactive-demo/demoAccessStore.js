import { DEMO_DB_STORAGE_KEY } from './demoMode.js'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

function hoursAgo(hours) {
  return new Date(Date.now() - hours * HOUR).toISOString()
}

function daysAgo(days) {
  return new Date(Date.now() - days * DAY).toISOString()
}

function daysAhead(days) {
  return new Date(Date.now() + days * DAY).toISOString()
}

const DEMO_PERMISSIONS = [
  { code: 'ACCESS.USERS.RECORD.R', module: 'Access', submodule: 'Users', resource: 'Users', action: 'Read', actionCode: 'R', description: 'View organisation users and profiles.' },
  { code: 'ACCESS.USERS.RECORD.C', module: 'Access', submodule: 'Users', resource: 'Users', action: 'Create', actionCode: 'C', description: 'Invite and onboard new users.' },
  { code: 'ACCESS.USERS.RECORD.U', module: 'Access', submodule: 'Users', resource: 'Users', action: 'Update', actionCode: 'U', description: 'Update user details and status.' },
  { code: 'ACCESS.USERS.RECORD.D', module: 'Access', submodule: 'Users', resource: 'Users', action: 'Delete', actionCode: 'D', description: 'Remove users from the organisation.' },
  { code: 'ACCESS.ROLES.RECORD.R', module: 'Access', submodule: 'Roles', resource: 'Roles', action: 'Read', actionCode: 'R', description: 'Inspect organisational roles and permissions.' },
  { code: 'ACCESS.ROLES.RECORD.MG', module: 'Access', submodule: 'Roles', resource: 'Roles', action: 'Manage', actionCode: 'MG', description: 'Create roles and assign permissions.' },
  { code: 'ACCESS.DEPARTMENTS.RECORD.MG', module: 'Access', submodule: 'Departments', resource: 'Departments', action: 'Manage', actionCode: 'MG', description: 'Create and update organisational departments.' },
  { code: 'ACCESS.BUSINESS_UNITS.RECORD.MG', module: 'Access', submodule: 'Business Units', resource: 'Business Units', action: 'Manage', actionCode: 'MG', description: 'Create and manage branches and stores.' },
  { code: 'INVENTORY.ITEMS.RECORD.R', module: 'Inventory', submodule: 'Stock', resource: 'Stock Items', action: 'Read', actionCode: 'R', description: 'View stock levels and SKU catalogue.' },
  { code: 'INVENTORY.ITEMS.RECORD.U', module: 'Inventory', submodule: 'Stock', resource: 'Stock Items', action: 'Update', actionCode: 'U', description: 'Adjust and update stock item records.' },
  { code: 'INVENTORY.RECEIPTS.RECORD.AP', module: 'Inventory', submodule: 'Receiving', resource: 'Stock Receipts', action: 'Approve', actionCode: 'AP', description: 'Approve incoming stock receipts.' },
  { code: 'POINT_OF_SALE.ORDERS.RECORD.C', module: 'Point of Sale', submodule: 'Checkout', resource: 'Counter Sales', action: 'Create', actionCode: 'C', description: 'Record counter sales and receipts.' },
  { code: 'POINT_OF_SALE.SHIFTS.RECORD.R', module: 'Point of Sale', submodule: 'Registers', resource: 'Shift Summaries', action: 'Read', actionCode: 'R', description: 'View till summaries and cashier balances.' },
  { code: 'SALES.ORDERS.RECORD.R', module: 'Sales', submodule: 'Orders', resource: 'Sales Orders', action: 'Read', actionCode: 'R', description: 'View customer sales orders.' },
  { code: 'SALES.ORDERS.RECORD.AP', module: 'Sales', submodule: 'Orders', resource: 'Sales Orders', action: 'Approve', actionCode: 'AP', description: 'Approve wholesale and credit orders.' },
  { code: 'WAREHOUSE.PICK_LISTS.RECORD.DS', module: 'Warehouse', submodule: 'Fulfilment', resource: 'Pick Lists', action: 'Dispatch', actionCode: 'DS', description: 'Prepare and dispatch fulfilled stock.' },
  { code: 'PROCUREMENT.REQUESTS.RECORD.C', module: 'Procurement', submodule: 'Requisitions', resource: 'Purchase Requests', action: 'Create', actionCode: 'C', description: 'Raise supplier replenishment requests.' },
  { code: 'PROCUREMENT.REQUESTS.RECORD.AP', module: 'Procurement', submodule: 'Requisitions', resource: 'Purchase Requests', action: 'Approve', actionCode: 'AP', description: 'Approve supplier purchase orders.' },
  { code: 'FINANCE.INVOICES.RECORD.R', module: 'Finance', submodule: 'Accounts Payable', resource: 'Supplier Invoices', action: 'Read', actionCode: 'R', description: 'Inspect supplier and sales invoices.' },
  { code: 'FINANCE.INVOICES.RECORD.RC', module: 'Finance', submodule: 'Reconciliation', resource: 'Ledgers', action: 'Reconcile', actionCode: 'RC', description: 'Reconcile settlements and ledger batches.' },
  { code: 'SECURITY.SESSIONS.RECORD.MG', module: 'Security', submodule: 'Sessions', resource: 'Active Sessions', action: 'Manage', actionCode: 'MG', description: 'Review and revoke active device sessions.' },
  { code: 'SECURITY.MFA.POLICY.CF', module: 'Security', submodule: 'Multi-factor Auth', resource: 'MFA Policy', action: 'Configure', actionCode: 'CF', description: 'Configure organisation MFA and timeout policy.' },
]

export function createInitialDemoDb() {
  return {
    departments: [
      {
        id: 'dept-ops',
        name: 'Operations',
        description: 'Day-to-day branch operations, stock receipts, and fulfilment.',
        parentDepartmentId: '',
        managerUserId: 'usr-maya',
        status: 'ACTIVE',
        createdAt: daysAgo(120),
      },
      {
        id: 'dept-sales',
        name: 'Sales & Commercial',
        description: 'Counter sales, wholesale orders, and customer accounts.',
        parentDepartmentId: '',
        managerUserId: 'usr-wanjiku',
        status: 'ACTIVE',
        createdAt: daysAgo(110),
      },
      {
        id: 'dept-purch',
        name: 'Procurement & Supply',
        description: 'Supplier sourcing, purchase requisitions, and depot receiving.',
        parentDepartmentId: 'dept-ops',
        managerUserId: 'usr-sam',
        status: 'ACTIVE',
        createdAt: daysAgo(95),
      },
      {
        id: 'dept-fin',
        name: 'Finance & Treasury',
        description: 'Invoicing, cash reconciliations, and payment controls.',
        parentDepartmentId: '',
        managerUserId: 'usr-grace',
        status: 'ACTIVE',
        createdAt: daysAgo(115),
      },
      {
        id: 'dept-hr',
        name: 'People & Administration',
        description: 'Staff onboarding, shift schedules, and workspace governance.',
        parentDepartmentId: '',
        managerUserId: 'usr-amani',
        status: 'ACTIVE',
        createdAt: daysAgo(105),
      },
    ],
    businessUnits: [
      {
        id: 'bu-central',
        name: 'Central Store',
        type: 'STORE',
        description: 'Flagship town retail outlet and customer collection desk.',
        departmentId: 'dept-ops',
        managerUserId: 'usr-maya',
        status: 'ACTIVE',
        createdAt: daysAgo(100),
      },
      {
        id: 'bu-riverside',
        name: 'Riverside Store',
        type: 'STORE',
        description: 'Regional retail storefront serving Riverside commercial district.',
        departmentId: 'dept-sales',
        managerUserId: 'usr-wanjiku',
        status: 'ACTIVE',
        createdAt: daysAgo(85),
      },
      {
        id: 'bu-depot',
        name: 'West Dispatch Depot',
        type: 'WAREHOUSE',
        description: 'Bulk receiving bay and regional dispatch hub.',
        departmentId: 'dept-purch',
        managerUserId: 'usr-sam',
        status: 'ACTIVE',
        createdAt: daysAgo(80),
      },
      {
        id: 'bu-hq',
        name: 'Head Office',
        type: 'OFFICE',
        description: 'Executive governance, shared finance, and compliance unit.',
        departmentId: '',
        managerUserId: 'usr-amani',
        status: 'ACTIVE',
        createdAt: daysAgo(125),
      },
    ],
    roles: [
      {
        id: 'role-org-admin',
        name: 'Organisation Administrator',
        description: 'Full administrative oversight across users, departments, roles, modules, and security.',
        scopeType: 'ORGANISATION',
        dataScope: 'ALL_RECORDS',
        status: 'ACTIVE',
        restrictions: 'Audit entries are immutable once recorded.',
        modules: ['ACCESS', 'SECURITY', 'INVENTORY', 'SALES', 'POINT_OF_SALE', 'PROCUREMENT', 'FINANCE', 'WAREHOUSE'],
        permissions: DEMO_PERMISSIONS.map(item => item.code),
        createdAt: daysAgo(125),
      },
      {
        id: 'role-dept-mgr',
        name: 'Department Manager',
        description: 'Approves operational requisitions, stock receipts, and departmental orders.',
        scopeType: 'DEPARTMENT',
        dataScope: 'TEAM_RECORDS',
        status: 'ACTIVE',
        restrictions: 'Scoped to assigned departments.',
        modules: ['INVENTORY', 'SALES', 'POINT_OF_SALE', 'PROCUREMENT', 'WAREHOUSE'],
        permissions: [
          'ACCESS.USERS.RECORD.R',
          'INVENTORY.ITEMS.RECORD.R',
          'INVENTORY.ITEMS.RECORD.U',
          'INVENTORY.RECEIPTS.RECORD.AP',
          'SALES.ORDERS.RECORD.R',
          'SALES.ORDERS.RECORD.AP',
          'PROCUREMENT.REQUESTS.RECORD.C',
          'PROCUREMENT.REQUESTS.RECORD.AP',
          'WAREHOUSE.PICK_LISTS.RECORD.DS',
        ],
        createdAt: daysAgo(118),
      },
      {
        id: 'role-branch-sup',
        name: 'Branch Supervisor',
        description: 'Manages daily point-of-sale shifts, stock movements, and store handovers.',
        scopeType: 'BUSINESS_UNIT',
        dataScope: 'ASSIGNED_RECORDS',
        status: 'ACTIVE',
        restrictions: 'Cannot modify organisation-wide roles or MFA policy.',
        modules: ['POINT_OF_SALE', 'INVENTORY', 'WAREHOUSE'],
        permissions: [
          'INVENTORY.ITEMS.RECORD.R',
          'INVENTORY.ITEMS.RECORD.U',
          'POINT_OF_SALE.ORDERS.RECORD.C',
          'POINT_OF_SALE.SHIFTS.RECORD.R',
          'WAREHOUSE.PICK_LISTS.RECORD.DS',
        ],
        createdAt: daysAgo(90),
      },
      {
        id: 'role-fin-ctrl',
        name: 'Finance Controller',
        description: 'Oversees invoices, reconciliations, and payment verification within Finance.',
        scopeType: 'DEPARTMENT',
        dataScope: 'ALL_RECORDS',
        status: 'ACTIVE',
        restrictions: 'Cannot approve self-initiated purchase orders.',
        modules: ['FINANCE', 'SALES', 'PROCUREMENT'],
        permissions: [
          'SALES.ORDERS.RECORD.R',
          'PROCUREMENT.REQUESTS.RECORD.AP',
          'FINANCE.INVOICES.RECORD.R',
          'FINANCE.INVOICES.RECORD.RC',
        ],
        createdAt: daysAgo(90),
      },
      {
        id: 'role-viewer',
        name: 'Workspace Auditor',
        description: 'Read-only access across operational reports, users, and financial records.',
        scopeType: 'ORGANISATION',
        dataScope: 'ALL_RECORDS',
        status: 'ACTIVE',
        restrictions: 'Read-only permission set.',
        modules: ['INVENTORY', 'SALES', 'FINANCE'],
        permissions: [
          'ACCESS.USERS.RECORD.R',
          'ACCESS.ROLES.RECORD.R',
          'INVENTORY.ITEMS.RECORD.R',
          'SALES.ORDERS.RECORD.R',
          'FINANCE.INVOICES.RECORD.R',
        ],
        createdAt: daysAgo(75),
      },
    ],
    users: [
      {
        id: 'usr-amani',
        firstName: 'Amani',
        lastName: 'Mwangi',
        email: 'amani.mwangi@mwangaza-demo.stoxa.app',
        username: 'amani.mwangi',
        phoneNumber: '+254712100001',
        status: 'ACTIVE',
        roleId: 'role-org-admin',
        roleIds: ['role-org-admin'],
        departmentId: 'dept-hr',
        departmentIds: ['dept-hr', 'dept-ops'],
        businessUnitId: 'bu-hq',
        businessUnitIds: ['bu-hq'],
        onboardingMethod: 'ACTIVE',
        lastSeenAt: hoursAgo(0.5),
        createdAt: daysAgo(125),
      },
      {
        id: 'usr-wanjiku',
        firstName: 'Wanjiku',
        lastName: 'Kamau',
        email: 'wanjiku.kamau@mwangaza-demo.stoxa.app',
        username: 'wanjiku.kamau',
        phoneNumber: '+254712100002',
        status: 'ACTIVE',
        roleId: 'role-dept-mgr',
        roleIds: ['role-dept-mgr'],
        departmentId: 'dept-sales',
        departmentIds: ['dept-sales'],
        businessUnitId: 'bu-riverside',
        businessUnitIds: ['bu-riverside'],
        onboardingMethod: 'ACTIVE',
        lastSeenAt: hoursAgo(2),
        createdAt: daysAgo(110),
      },
      {
        id: 'usr-maya',
        firstName: 'Maya',
        lastName: 'Otieno',
        email: 'maya.otieno@mwangaza-demo.stoxa.app',
        username: 'maya.otieno',
        phoneNumber: '+254712100003',
        status: 'ACTIVE',
        roleId: 'role-dept-mgr',
        roleIds: ['role-dept-mgr'],
        departmentId: 'dept-ops',
        departmentIds: ['dept-ops'],
        businessUnitId: 'bu-central',
        businessUnitIds: ['bu-central'],
        onboardingMethod: 'ACTIVE',
        lastSeenAt: hoursAgo(1),
        createdAt: daysAgo(102),
      },
      {
        id: 'usr-sam',
        firstName: 'Sam',
        lastName: 'Ochieng',
        email: 'sam.ochieng@mwangaza-demo.stoxa.app',
        username: 'sam.ochieng',
        phoneNumber: '+254712100004',
        status: 'ACTIVE',
        roleId: 'role-branch-sup',
        roleIds: ['role-branch-sup'],
        departmentId: 'dept-purch',
        departmentIds: ['dept-purch'],
        businessUnitId: 'bu-depot',
        businessUnitIds: ['bu-depot'],
        onboardingMethod: 'ACTIVE',
        lastSeenAt: hoursAgo(5),
        createdAt: daysAgo(88),
      },
      {
        id: 'usr-grace',
        firstName: 'Grace',
        lastName: 'Njeri',
        email: 'grace.njeri@mwangaza-demo.stoxa.app',
        username: 'grace.njeri',
        phoneNumber: '+254712100005',
        status: 'ACTIVE',
        roleId: 'role-fin-ctrl',
        roleIds: ['role-fin-ctrl'],
        departmentId: 'dept-fin',
        departmentIds: ['dept-fin'],
        businessUnitId: 'bu-hq',
        businessUnitIds: ['bu-hq'],
        onboardingMethod: 'ACTIVE',
        lastSeenAt: hoursAgo(4),
        createdAt: daysAgo(84),
      },
      {
        id: 'usr-zuri',
        firstName: 'Zuri',
        lastName: 'Njoroge',
        email: 'zuri.njoroge@mwangaza-demo.stoxa.app',
        username: 'zuri.njoroge',
        phoneNumber: '+254712100006',
        status: 'INVITED',
        roleId: 'role-viewer',
        roleIds: ['role-viewer'],
        departmentId: 'dept-fin',
        departmentIds: ['dept-fin'],
        businessUnitId: 'bu-hq',
        businessUnitIds: ['bu-hq'],
        onboardingMethod: 'EMAIL_INVITATION',
        lastSeenAt: null,
        createdAt: daysAgo(2),
      },
      {
        id: 'usr-brian',
        firstName: 'Brian',
        lastName: 'Mutua',
        email: 'brian.mutua@mwangaza-demo.stoxa.app',
        username: 'brian.mutua',
        phoneNumber: '+254712100007',
        status: 'SUSPENDED',
        roleId: 'role-branch-sup',
        roleIds: ['role-branch-sup'],
        departmentId: 'dept-ops',
        departmentIds: ['dept-ops'],
        businessUnitId: 'bu-central',
        businessUnitIds: ['bu-central'],
        onboardingMethod: 'ACTIVE',
        lastSeenAt: daysAgo(12),
        createdAt: daysAgo(70),
      },
    ],
    moduleAssignments: [
      { id: 'mod-1', moduleCode: 'INVENTORY', moduleName: 'Inventory', targetType: 'DEPARTMENT', targetId: 'dept-ops', status: 'ASSIGNED', createdAt: daysAgo(90) },
      { id: 'mod-2', moduleCode: 'POINT_OF_SALE', moduleName: 'Point of Sale', targetType: 'BUSINESS_UNIT', targetId: 'bu-central', status: 'ASSIGNED', createdAt: daysAgo(88) },
      { id: 'mod-3', moduleCode: 'POINT_OF_SALE', moduleName: 'Point of Sale', targetType: 'BUSINESS_UNIT', targetId: 'bu-riverside', status: 'ASSIGNED', createdAt: daysAgo(85) },
      { id: 'mod-4', moduleCode: 'SALES', moduleName: 'Sales', targetType: 'DEPARTMENT', targetId: 'dept-sales', status: 'ASSIGNED', createdAt: daysAgo(82) },
      { id: 'mod-5', moduleCode: 'PROCUREMENT', moduleName: 'Procurement', targetType: 'DEPARTMENT', targetId: 'dept-purch', status: 'ASSIGNED', createdAt: daysAgo(76) },
      { id: 'mod-6', moduleCode: 'FINANCE', moduleName: 'Finance', targetType: 'DEPARTMENT', targetId: 'dept-fin', status: 'ASSIGNED', createdAt: daysAgo(75) },
      { id: 'mod-7', moduleCode: 'WAREHOUSE', moduleName: 'Warehouse', targetType: 'BUSINESS_UNIT', targetId: 'bu-depot', status: 'ASSIGNED', createdAt: daysAgo(70) },
      { id: 'mod-8', moduleCode: 'ACCESS', moduleName: 'Access', targetType: 'ROLE', targetId: 'role-org-admin', status: 'ASSIGNED', createdAt: daysAgo(125) },
    ],
    permissions: DEMO_PERMISSIONS,
    auditLogs: [
      { id: 'log-1', actor: 'amani.mwangi@mwangaza-demo.stoxa.app', action: 'User invited', target: 'zuri.njoroge@mwangaza-demo.stoxa.app', module: 'Users', at: hoursAgo(6), status: 'success' },
      { id: 'log-2', actor: 'amani.mwangi@mwangaza-demo.stoxa.app', action: 'User suspended', target: 'brian.mutua@mwangaza-demo.stoxa.app', module: 'Users', at: daysAgo(1), status: 'warning' },
      { id: 'log-3', actor: 'wanjiku.kamau@mwangaza-demo.stoxa.app', action: 'Permissions updated', target: 'Department Manager', module: 'Permissions', at: daysAgo(2), status: 'success' },
      { id: 'log-4', actor: 'amani.mwangi@mwangaza-demo.stoxa.app', action: 'Module assigned', target: 'Warehouse → West Dispatch Depot', module: 'Modules', at: daysAgo(4), status: 'success' },
      { id: 'log-5', actor: 'amani.mwangi@mwangaza-demo.stoxa.app', action: 'Role reviewed', target: 'Finance Controller', module: 'Roles', at: daysAgo(5), status: 'success' },
    ],
    security: {
      sessions: [
        {
          id: 'sess-demo-current',
          deviceName: 'Chrome on Windows · Desktop',
          browser: 'Chrome 132',
          os: 'Windows 11',
          ipAddress: '197.248.42.18',
          location: 'Nairobi, Kenya',
          current: true,
          createdAt: daysAgo(2),
          lastSeenAt: hoursAgo(0.1),
          expiresAt: daysAhead(5),
          revokedAt: null,
        },
        {
          id: 'sess-demo-mobile',
          deviceName: 'STOXA Mobile on Android',
          browser: 'STOXA App 2.4',
          os: 'Android 15',
          ipAddress: '105.163.14.90',
          location: 'Nairobi, Kenya',
          current: false,
          createdAt: daysAgo(4),
          lastSeenAt: hoursAgo(3),
          expiresAt: daysAhead(10),
          revokedAt: null,
        },
        {
          id: 'sess-demo-tablet',
          deviceName: 'Safari on iPadOS · Riverside Store',
          browser: 'Safari 18',
          os: 'iPadOS 18',
          ipAddress: '197.248.55.12',
          location: 'Kisumu, Kenya',
          current: false,
          createdAt: daysAgo(6),
          lastSeenAt: daysAgo(1),
          expiresAt: daysAhead(7),
          revokedAt: null,
        },
        {
          id: 'sess-demo-ended',
          deviceName: 'Firefox on Linux',
          browser: 'Firefox 130',
          os: 'Ubuntu 24.04',
          ipAddress: '41.89.112.40',
          location: 'Mombasa, Kenya',
          current: false,
          createdAt: daysAgo(14),
          lastSeenAt: daysAgo(9),
          expiresAt: daysAgo(2),
          revokedAt: daysAgo(9),
        },
      ],
      mfa: {
        enrolled: false,
        method: 'TOTP',
        secret: 'STOXA2DEMO5MFA7K',
        recoveryCodes: [],
      },
      mfaPolicy: {
        available: true,
        requirement: 'optional',
        sessionTimeoutMinutes: 480,
        inactivityTimeoutMinutes: 30,
      },
    },
  }
}

export function readDemoDb() {
  if (typeof sessionStorage === 'undefined') return createInitialDemoDb()
  try {
    const raw = sessionStorage.getItem(DEMO_DB_STORAGE_KEY)
    if (!raw) {
      const initial = createInitialDemoDb()
      sessionStorage.setItem(DEMO_DB_STORAGE_KEY, JSON.stringify(initial))
      return initial
    }
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.roles)) {
      const initial = createInitialDemoDb()
      sessionStorage.setItem(DEMO_DB_STORAGE_KEY, JSON.stringify(initial))
      return initial
    }
    return parsed
  } catch {
    return createInitialDemoDb()
  }
}

export function writeDemoDb(nextDb) {
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem(DEMO_DB_STORAGE_KEY, JSON.stringify(nextDb))
    } catch {
      // Ignore storage quota issues in constrained preview browsers.
    }
  }
  return nextDb
}

export function resetDemoDb() {
  const fresh = createInitialDemoDb()
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem(DEMO_DB_STORAGE_KEY, JSON.stringify(fresh))
    } catch {
      // Ignore storage quota issues.
    }
  }
  return fresh
}

export function fullNameForUser(user) {
  if (!user) return ''
  return [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || user.name || user.email || ''
}

export function appendAuditLog(db, { actor = 'demo.admin@mwangaza-demo.stoxa.app', action, target, module, status = 'success' }) {
  const entry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actor,
    action,
    target,
    module,
    status,
    at: new Date().toISOString(),
  }
  return [entry, ...(db.auditLogs || [])].slice(0, 100)
}

export function enrichUser(user, db) {
  const roleIds = Array.isArray(user.roleIds) && user.roleIds.length ? user.roleIds : (user.roleId ? [user.roleId] : [])
  const deptIds = Array.isArray(user.departmentIds) && user.departmentIds.length ? user.departmentIds : (user.departmentId ? [user.departmentId] : [])
  const unitIds = Array.isArray(user.businessUnitIds) && user.businessUnitIds.length ? user.businessUnitIds : (user.businessUnitId ? [user.businessUnitId] : [])

  const assignedRoles = roleIds.map(id => db.roles.find(r => r.id === id)).filter(Boolean)
  const assignedDepts = deptIds.map(id => db.departments.find(d => d.id === id)).filter(Boolean)
  const assignedUnits = unitIds.map(id => db.businessUnits.find(b => b.id === id)).filter(Boolean)

  return {
    ...user,
    name: fullNameForUser(user),
    role: assignedRoles[0] || null,
    roleName: assignedRoles.map(r => r.name).join(', ') || user.roleName || '',
    roles: assignedRoles,
    department: assignedDepts[0] || null,
    departmentName: assignedDepts.map(d => d.name).join(', ') || user.departmentName || '',
    departments: assignedDepts,
    businessUnit: assignedUnits[0] || null,
    businessUnitName: assignedUnits.map(b => b.name).join(', ') || user.businessUnitName || '',
    businessUnits: assignedUnits,
  }
}

export function enrichDepartment(department, db) {
  const manager = db.users.find(u => u.id === department.managerUserId)
  const parent = db.departments.find(d => d.id === department.parentDepartmentId)
  const members = db.users
    .filter(u => u.departmentId === department.id || (Array.isArray(u.departmentIds) && u.departmentIds.includes(department.id)))
    .map(u => ({ id: u.id, name: fullNameForUser(u), email: u.email, status: u.status }))
  const businessUnits = db.businessUnits.filter(b => b.departmentId === department.id)

  return {
    ...department,
    managerName: fullNameForUser(manager) || '',
    manager: manager ? { id: manager.id, name: fullNameForUser(manager) } : null,
    parentDepartmentName: parent?.name || '',
    parent: parent ? { id: parent.id, name: parent.name } : null,
    members,
    memberCount: members.length,
    businessUnitCount: businessUnits.length,
  }
}

export function enrichBusinessUnit(unit, db) {
  const manager = db.users.find(u => u.id === unit.managerUserId)
  const department = db.departments.find(d => d.id === unit.departmentId)
  const members = db.users
    .filter(u => u.businessUnitId === unit.id || (Array.isArray(u.businessUnitIds) && u.businessUnitIds.includes(unit.id)))
    .map(u => ({ id: u.id, name: fullNameForUser(u), email: u.email, status: u.status }))

  return {
    ...unit,
    managerName: fullNameForUser(manager) || '',
    manager: manager ? { id: manager.id, name: fullNameForUser(manager) } : null,
    departmentName: department?.name || '',
    department: department ? { id: department.id, name: department.name } : null,
    members,
    memberCount: members.length,
  }
}

export function enrichRole(role, db) {
  const permissionList = (role.permissions || []).map(code => {
    const match = db.permissions.find(p => p.code === code)
    return match || { code, name: code }
  })
  const assignedUsers = db.users
    .filter(u => u.roleId === role.id || (Array.isArray(u.roleIds) && u.roleIds.includes(role.id)))
    .map(u => ({ id: u.id, name: fullNameForUser(u), email: u.email, status: u.status }))

  return {
    ...role,
    permissions: permissionList,
    permissionCount: permissionList.length,
    assignedUsers,
    userCount: assignedUsers.length,
  }
}

export function enrichModuleAssignment(assignment, db) {
  let targetName = assignment.targetName || assignment.targetId
  if (assignment.targetType === 'USER') {
    const user = db.users.find(u => u.id === assignment.targetId)
    if (user) targetName = fullNameForUser(user)
  } else if (assignment.targetType === 'ROLE') {
    const role = db.roles.find(r => r.id === assignment.targetId)
    if (role) targetName = role.name
  } else if (assignment.targetType === 'DEPARTMENT') {
    const dept = db.departments.find(d => d.id === assignment.targetId)
    if (dept) targetName = dept.name
  } else if (assignment.targetType === 'BUSINESS_UNIT') {
    const unit = db.businessUnits.find(b => b.id === assignment.targetId)
    if (unit) targetName = unit.name
  }

  return {
    ...assignment,
    moduleName: assignment.moduleName || assignment.moduleCode.replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase()).replace(/\B\w+/g, s => s.toLowerCase()),
    targetName,
  }
}
