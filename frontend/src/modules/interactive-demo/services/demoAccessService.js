import { ApiError } from '../../../services/apiRequest.js'
import {
  appendAuditLog,
  enrichBusinessUnit,
  enrichDepartment,
  enrichModuleAssignment,
  enrichRole,
  enrichUser,
  fullNameForUser,
  readDemoDb,
  writeDemoDb,
} from '../demoAccessStore.js'

function notFound(label) {
  return new ApiError(`${label} could not be found in this demo workspace.`, { status: 404, code: 'NOT_FOUND' })
}

export async function listDemoUsers() {
  const db = readDemoDb()
  const users = db.users.map(user => enrichUser(user, db))
  const pendingInvitations = users.filter(user => ['INVITED', 'PENDING'].includes(String(user.status || '').toUpperCase())).length
  return { items: users, total: users.length, pendingInvitations }
}

export async function getDemoUser(userId) {
  const db = readDemoDb()
  const found = db.users.find(u => u.id === userId || u.email === userId)
  if (!found) throw notFound('User')
  return { user: enrichUser(found, db) }
}

export async function inviteDemoUser(payload) {
  const db = readDemoDb()
  const email = String(payload.email || '').trim().toLowerCase()
  const username = String(payload.username || '').trim().toLowerCase()
  if (db.users.some(u => u.email.toLowerCase() === email)) {
    throw new ApiError('A user with this email already exists in the organisation.', { status: 409, code: 'EMAIL_EXISTS' })
  }
  if (username && db.users.some(u => (u.username || '').toLowerCase() === username)) {
    throw new ApiError('This username is already taken in the organisation.', { status: 409, code: 'USERNAME_EXISTS' })
  }

  const roleIds = Array.isArray(payload.roleIds) ? payload.roleIds : (payload.roleId ? [payload.roleId] : [])
  const departmentIds = Array.isArray(payload.departmentIds) ? payload.departmentIds : (payload.departmentId ? [payload.departmentId] : [])
  const businessUnitIds = Array.isArray(payload.businessUnitIds) ? payload.businessUnitIds : (payload.businessUnitId ? [payload.businessUnitId] : [])

  const newUser = {
    id: `usr-demo-${Date.now().toString(36)}`,
    firstName: String(payload.firstName || '').trim(),
    lastName: String(payload.lastName || '').trim(),
    email,
    username: username || email.split('@')[0],
    phoneNumber: String(payload.phoneNumber || '').trim(),
    onboardingMethod: payload.onboardingMethod || 'EMAIL_INVITATION',
    status: payload.onboardingMethod === 'EMAIL_INVITATION' ? 'INVITED' : 'ACTIVE',
    roleId: roleIds[0] || '',
    roleIds,
    departmentId: departmentIds[0] || '',
    departmentIds,
    businessUnitId: businessUnitIds[0] || '',
    businessUnitIds,
    lastSeenAt: null,
    createdAt: new Date().toISOString(),
  }

  const nextDb = {
    ...db,
    users: [newUser, ...db.users],
    auditLogs: appendAuditLog(db, {
      action: newUser.status === 'INVITED' ? 'User invited' : 'User created',
      target: newUser.email,
      module: 'Users',
      status: 'success',
    }),
  }
  writeDemoDb(nextDb)
  const enriched = enrichUser(newUser, nextDb)
  return { user: enriched, ...enriched }
}

export async function updateDemoUser(userId, payload) {
  const db = readDemoDb()
  const idx = db.users.findIndex(u => u.id === userId || u.email === userId)
  if (idx < 0) throw notFound('User')

  const existing = db.users[idx]
  const roleId = payload.roleId !== undefined ? payload.roleId : existing.roleId
  const departmentId = payload.departmentId !== undefined ? payload.departmentId : existing.departmentId
  const businessUnitId = payload.businessUnitId !== undefined ? payload.businessUnitId : existing.businessUnitId

  const updated = {
    ...existing,
    ...payload,
    roleId,
    roleIds: roleId ? [roleId] : [],
    departmentId,
    departmentIds: departmentId ? [departmentId] : [],
    businessUnitId,
    businessUnitIds: businessUnitId ? [businessUnitId] : [],
  }

  const users = [...db.users]
  users[idx] = updated
  const nextDb = {
    ...db,
    users,
    auditLogs: appendAuditLog(db, {
      action: 'User updated',
      target: updated.email,
      module: 'Users',
      status: 'success',
    }),
  }
  writeDemoDb(nextDb)
  return { user: enrichUser(updated, nextDb) }
}

export async function updateDemoUserStatus(userId, payload) {
  const db = readDemoDb()
  const idx = db.users.findIndex(u => u.id === userId || u.email === userId)
  if (idx < 0) throw notFound('User')

  const updated = { ...db.users[idx], status: payload.status || 'ACTIVE' }
  const users = [...db.users]
  users[idx] = updated
  const nextDb = {
    ...db,
    users,
    auditLogs: appendAuditLog(db, {
      action: updated.status === 'SUSPENDED' ? 'User suspended' : 'User activated',
      target: updated.email,
      module: 'Users',
      status: updated.status === 'SUSPENDED' ? 'warning' : 'success',
    }),
  }
  writeDemoDb(nextDb)
  return { user: enrichUser(updated, nextDb) }
}

export async function removeDemoUser(userId) {
  const db = readDemoDb()
  const found = db.users.find(u => u.id === userId || u.email === userId)
  if (!found) throw notFound('User')

  const nextDb = {
    ...db,
    users: db.users.filter(u => u.id !== found.id),
    moduleAssignments: db.moduleAssignments.filter(m => !(m.targetType === 'USER' && m.targetId === found.id)),
    auditLogs: appendAuditLog(db, {
      action: 'User removed',
      target: found.email,
      module: 'Users',
      status: 'warning',
    }),
  }
  writeDemoDb(nextDb)
  return null
}

export async function listDemoDepartments() {
  const db = readDemoDb()
  const departments = db.departments.map(dept => enrichDepartment(dept, db))
  return { items: departments, total: departments.length }
}

export async function getDemoDepartment(id) {
  const db = readDemoDb()
  const found = db.departments.find(d => d.id === id)
  if (!found) throw notFound('Department')
  return { department: enrichDepartment(found, db) }
}

export async function createDemoDepartment(payload) {
  const db = readDemoDb()
  const name = String(payload.name || '').trim()
  if (!name) throw new ApiError('Enter a department name.', { status: 422 })
  const created = {
    id: `dept-demo-${Date.now().toString(36)}`,
    name,
    description: String(payload.description || '').trim(),
    parentDepartmentId: payload.parentDepartmentId || '',
    managerUserId: payload.managerUserId || '',
    status: payload.status || 'ACTIVE',
    createdAt: new Date().toISOString(),
  }
  const businessUnits = payload.businessUnitId
    ? db.businessUnits.map(b => (b.id === payload.businessUnitId ? { ...b, departmentId: created.id } : b))
    : db.businessUnits

  const nextDb = {
    ...db,
    departments: [created, ...db.departments],
    businessUnits,
    auditLogs: appendAuditLog(db, {
      action: 'Department created',
      target: created.name,
      module: 'Departments',
      status: 'success',
    }),
  }
  writeDemoDb(nextDb)
  return { department: enrichDepartment(created, nextDb) }
}

export async function updateDemoDepartment(id, payload) {
  const db = readDemoDb()
  const idx = db.departments.findIndex(d => d.id === id)
  if (idx < 0) throw notFound('Department')
  const updated = { ...db.departments[idx], ...payload }
  const departments = [...db.departments]
  departments[idx] = updated
  const nextDb = {
    ...db,
    departments,
    auditLogs: appendAuditLog(db, {
      action: 'Department updated',
      target: updated.name,
      module: 'Departments',
      status: 'success',
    }),
  }
  writeDemoDb(nextDb)
  return { department: enrichDepartment(updated, nextDb) }
}

export async function deleteDemoDepartment(id) {
  const db = readDemoDb()
  const found = db.departments.find(d => d.id === id)
  if (!found) throw notFound('Department')
  const nextDb = {
    ...db,
    departments: db.departments
      .filter(d => d.id !== id)
      .map(d => (d.parentDepartmentId === id ? { ...d, parentDepartmentId: '' } : d)),
    businessUnits: db.businessUnits.map(b => (b.departmentId === id ? { ...b, departmentId: '' } : b)),
    users: db.users.map(u => ({
      ...u,
      departmentId: u.departmentId === id ? '' : u.departmentId,
      departmentIds: (u.departmentIds || []).filter(item => item !== id),
    })),
    moduleAssignments: db.moduleAssignments.filter(m => !(m.targetType === 'DEPARTMENT' && m.targetId === id)),
    auditLogs: appendAuditLog(db, {
      action: 'Department removed',
      target: found.name,
      module: 'Departments',
      status: 'warning',
    }),
  }
  writeDemoDb(nextDb)
  return null
}

export async function listDemoBusinessUnits() {
  const db = readDemoDb()
  const businessUnits = db.businessUnits.map(unit => enrichBusinessUnit(unit, db))
  return { items: businessUnits, total: businessUnits.length }
}

export async function getDemoBusinessUnit(id) {
  const db = readDemoDb()
  const found = db.businessUnits.find(b => b.id === id)
  if (!found) throw notFound('Business unit')
  return { businessUnit: enrichBusinessUnit(found, db) }
}

export async function createDemoBusinessUnit(payload) {
  const db = readDemoDb()
  const name = String(payload.name || '').trim()
  if (!name) throw new ApiError('Enter a business unit name.', { status: 422 })
  const created = {
    id: `bu-demo-${Date.now().toString(36)}`,
    name,
    type: payload.type || 'BRANCH',
    description: String(payload.description || '').trim(),
    departmentId: payload.departmentId || '',
    managerUserId: payload.managerUserId || '',
    status: payload.status || 'ACTIVE',
    createdAt: new Date().toISOString(),
  }
  const nextDb = {
    ...db,
    businessUnits: [created, ...db.businessUnits],
    auditLogs: appendAuditLog(db, {
      action: 'Business unit created',
      target: created.name,
      module: 'Business Units',
      status: 'success',
    }),
  }
  writeDemoDb(nextDb)
  return { businessUnit: enrichBusinessUnit(created, nextDb) }
}

export async function updateDemoBusinessUnit(id, payload) {
  const db = readDemoDb()
  const idx = db.businessUnits.findIndex(b => b.id === id)
  if (idx < 0) throw notFound('Business unit')
  const updated = { ...db.businessUnits[idx], ...payload }
  const businessUnits = [...db.businessUnits]
  businessUnits[idx] = updated
  const nextDb = {
    ...db,
    businessUnits,
    auditLogs: appendAuditLog(db, {
      action: 'Business unit updated',
      target: updated.name,
      module: 'Business Units',
      status: 'success',
    }),
  }
  writeDemoDb(nextDb)
  return { businessUnit: enrichBusinessUnit(updated, nextDb) }
}

export async function deleteDemoBusinessUnit(id) {
  const db = readDemoDb()
  const found = db.businessUnits.find(b => b.id === id)
  if (!found) throw notFound('Business unit')
  const nextDb = {
    ...db,
    businessUnits: db.businessUnits.filter(b => b.id !== id),
    users: db.users.map(u => ({
      ...u,
      businessUnitId: u.businessUnitId === id ? '' : u.businessUnitId,
      businessUnitIds: (u.businessUnitIds || []).filter(item => item !== id),
    })),
    moduleAssignments: db.moduleAssignments.filter(m => !(m.targetType === 'BUSINESS_UNIT' && m.targetId === id)),
    auditLogs: appendAuditLog(db, {
      action: 'Business unit removed',
      target: found.name,
      module: 'Business Units',
      status: 'warning',
    }),
  }
  writeDemoDb(nextDb)
  return null
}

export async function listDemoRoles() {
  const db = readDemoDb()
  const roles = db.roles.map(role => enrichRole(role, db))
  return { items: roles, total: roles.length }
}

export async function getDemoRole(roleId) {
  const db = readDemoDb()
  const found = db.roles.find(r => r.id === roleId)
  if (!found) throw notFound('Role')
  return { role: enrichRole(found, db) }
}

export async function createDemoRole(payload) {
  const db = readDemoDb()
  const name = String(payload.name || '').trim()
  if (!name) throw new ApiError('Enter a role name.', { status: 422 })
  const codes = Array.isArray(payload.permissionCodes)
    ? payload.permissionCodes
    : Array.isArray(payload.permissions)
      ? payload.permissions
      : []

  const modules = [...new Set(codes.map(code => String(code).split('.')[0]).filter(Boolean))]
  const created = {
    id: `role-demo-${Date.now().toString(36)}`,
    name,
    description: String(payload.description || '').trim(),
    scopeType: payload.scopeType || 'ORGANISATION',
    dataScope: payload.dataScope || 'ALL_RECORDS',
    status: payload.status || 'ACTIVE',
    restrictions: String(payload.restrictions || '').trim(),
    permissions: codes,
    modules,
    createdAt: new Date().toISOString(),
  }
  const nextDb = {
    ...db,
    roles: [created, ...db.roles],
    auditLogs: appendAuditLog(db, {
      action: 'Role created',
      target: created.name,
      module: 'Roles',
      status: 'success',
    }),
  }
  writeDemoDb(nextDb)
  return { role: enrichRole(created, nextDb) }
}

export async function updateDemoRole(roleId, payload) {
  const db = readDemoDb()
  const idx = db.roles.findIndex(r => r.id === roleId)
  if (idx < 0) throw notFound('Role')
  const updated = { ...db.roles[idx], ...payload }
  const roles = [...db.roles]
  roles[idx] = updated
  const nextDb = {
    ...db,
    roles,
    auditLogs: appendAuditLog(db, {
      action: 'Role updated',
      target: updated.name,
      module: 'Roles',
      status: 'success',
    }),
  }
  writeDemoDb(nextDb)
  return { role: enrichRole(updated, nextDb) }
}

export async function deleteDemoRole(roleId) {
  const db = readDemoDb()
  const found = db.roles.find(r => r.id === roleId)
  if (!found) throw notFound('Role')
  const nextDb = {
    ...db,
    roles: db.roles.filter(r => r.id !== roleId),
    users: db.users.map(u => ({
      ...u,
      roleId: u.roleId === roleId ? '' : u.roleId,
      roleIds: (u.roleIds || []).filter(item => item !== roleId),
    })),
    moduleAssignments: db.moduleAssignments.filter(m => !(m.targetType === 'ROLE' && m.targetId === roleId)),
    auditLogs: appendAuditLog(db, {
      action: 'Role removed',
      target: found.name,
      module: 'Roles',
      status: 'warning',
    }),
  }
  writeDemoDb(nextDb)
  return null
}

export async function listDemoPermissions() {
  const db = readDemoDb()
  return { items: db.permissions, total: db.permissions.length }
}

export async function getDemoEffectivePermissions(userId) {
  const db = readDemoDb()
  const user = db.users.find(u => u.id === userId || u.email === userId)
  if (!user) throw notFound('User')

  const roleIds = Array.isArray(user.roleIds) && user.roleIds.length ? user.roleIds : (user.roleId ? [user.roleId] : [])
  const assignedRoles = roleIds.map(id => db.roles.find(r => r.id === id)).filter(Boolean)
  const codeSet = new Set(assignedRoles.flatMap(r => r.permissions || []))
  const effectivePermissions = [...codeSet].map(code => db.permissions.find(p => p.code === code) || { code })

  return {
    user: enrichUser(user, db),
    roles: assignedRoles,
    effectivePermissions,
    permissions: effectivePermissions,
  }
}

export async function assignDemoPermissions(payload) {
  const db = readDemoDb()
  const roleId = payload.roleId
  const idx = db.roles.findIndex(r => r.id === roleId)
  if (idx < 0) throw notFound('Role')

  const nextCodes = Array.isArray(payload.permissionCodes)
    ? payload.permissionCodes
    : Array.isArray(payload.permissions)
      ? payload.permissions
      : []

  const existing = db.roles[idx]
  const updated = {
    ...existing,
    permissions: nextCodes,
    scopeType: payload.scopeType || existing.scopeType,
    dataScope: payload.dataScope || existing.dataScope,
    restrictions: payload.notes !== undefined ? payload.notes : existing.restrictions,
    modules: [...new Set(nextCodes.map(code => String(code).split('.')[0]).filter(Boolean))],
  }

  const roles = [...db.roles]
  roles[idx] = updated
  const nextDb = {
    ...db,
    roles,
    auditLogs: appendAuditLog(db, {
      action: 'Permissions updated',
      target: `${updated.name} (${nextCodes.length} permissions)`,
      module: 'Permissions',
      status: 'success',
    }),
  }
  writeDemoDb(nextDb)
  return { role: enrichRole(updated, nextDb) }
}

export async function listDemoModuleAssignments() {
  const db = readDemoDb()
  const items = db.moduleAssignments.map(item => enrichModuleAssignment(item, db))
  return { items, total: items.length }
}

export async function assignDemoModule(payload) {
  const db = readDemoDb()
  const moduleCode = String(payload.moduleCode || '').trim().toUpperCase()
  if (!moduleCode || !payload.targetType || !payload.targetId) {
    throw new ApiError('Select a module and assignment target.', { status: 422 })
  }
  const duplicate = db.moduleAssignments.find(
    item => item.moduleCode === moduleCode && item.targetType === payload.targetType && item.targetId === payload.targetId
  )
  if (duplicate) {
    throw new ApiError('This module is already assigned to the selected target.', { status: 409 })
  }

  const created = {
    id: `mod-demo-${Date.now().toString(36)}`,
    moduleCode,
    targetType: payload.targetType,
    targetId: payload.targetId,
    status: 'ASSIGNED',
    createdAt: new Date().toISOString(),
  }
  const enriched = enrichModuleAssignment(created, db)
  const nextDb = {
    ...db,
    moduleAssignments: [created, ...db.moduleAssignments],
    auditLogs: appendAuditLog(db, {
      action: 'Module assigned',
      target: `${enriched.moduleName} → ${enriched.targetName}`,
      module: 'Modules',
      status: 'success',
    }),
  }
  writeDemoDb(nextDb)
  return { assignment: enriched }
}

export async function unassignDemoModule(assignmentId) {
  const db = readDemoDb()
  const found = db.moduleAssignments.find(item => item.id === assignmentId)
  if (!found) throw notFound('Module assignment')
  const enriched = enrichModuleAssignment(found, db)
  const nextDb = {
    ...db,
    moduleAssignments: db.moduleAssignments.filter(item => item.id !== assignmentId),
    auditLogs: appendAuditLog(db, {
      action: 'Module unassigned',
      target: `${enriched.moduleName} (${enriched.targetName})`,
      module: 'Modules',
      status: 'warning',
    }),
  }
  writeDemoDb(nextDb)
  return null
}

export async function listDemoAuditLogs() {
  const db = readDemoDb()
  const items = Array.isArray(db.auditLogs) ? db.auditLogs : []
  return { items, total: items.length }
}

export function listDemoUserSummaryForTarget(user) {
  return fullNameForUser(user)
}
