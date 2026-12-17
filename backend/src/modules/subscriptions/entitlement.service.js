import { prisma } from '../../config/database.js'
import { conflict, forbidden } from '../../utils/AppError.js'
import { subscriptionView } from './subscription-view.js'
import { lockBilling } from './billing-lifecycle.service.js'

// MUST run in the same locked transaction as the mutation, never a read-then-create middleware.
export async function assertEntitlement(tx, organisationId, { moduleCode, capacity, increment = 1 } = {}) {
  await lockBilling(tx, organisationId)
  const sub = await tx.subscription.findUnique({ where: { organisationId }, include: { plan: true } })
  const view = subscriptionView(sub)
  if (!view?.accessGranted) throw forbidden('SUBSCRIPTION_ACCESS_REQUIRED', 'Active subscription access is required.')
  if (sub.arrangement === 'COMPLIMENTARY') {
    const grant = await tx.complimentaryGrant.findUnique({ where: { organisationId } })
    if (!grant || grant.revokedAt || grant.expiresAt <= new Date()) throw forbidden('COMPLIMENTARY_ACCESS_REVOKED', 'Complimentary access has expired or was revoked.')
  }
  if (moduleCode && !view.moduleCodes.includes(moduleCode)) throw forbidden('MODULE_NOT_INCLUDED', 'This module is not included in your subscription.')
  if (capacity) {
    if (!Number.isSafeInteger(increment) || increment < 0) throw conflict('INVALID_CAPACITY', 'Invalid capacity change.')
    const counters = {
      users: () => tx.organisationMembership.count({ where: { organisationId, status: { in: ['ACTIVE', 'PENDING'] } } }),
      branches: () => tx.businessLocation.count({ where: { organisationId, OR: [{ type: 'BRANCH' }, { type: null }] } }),
      warehouses: () => tx.businessLocation.count({ where: { organisationId, type: 'WAREHOUSE' } }),
      registers: () => tx.posRegister.count({ where: { organisationId } }),
    }
    const limit = capacity === 'users' ? view.includedUsers : view.capacity?.[capacity]
    if (!counters[capacity] || !Number.isSafeInteger(limit) || limit < 0) throw conflict('CAPACITY_UNCONFIRMED', 'The capacity allowance needs confirmation.')
    if (await counters[capacity]() + increment > limit) throw conflict('CAPACITY_EXCEEDED', 'Your subscription capacity has been reached.')
  }
  return view
}

export async function createEntitledResource(organisationId, body) {
  if (!['BRANCH', 'WAREHOUSE', 'REGISTER'].includes(body?.type) || typeof body.name !== 'string' || !body.name.trim() || body.name.length > 150) throw conflict('INVALID_RESOURCE', 'Provide a resource type and name.')
  return prisma.$transaction(async tx => {
    const capacity = { BRANCH: 'branches', WAREHOUSE: 'warehouses', REGISTER: 'registers' }[body.type]
    await assertEntitlement(tx, organisationId, { capacity, moduleCode: body.type === 'WAREHOUSE' ? 'WAREHOUSE' : body.type === 'REGISTER' ? 'POINT_OF_SALE' : undefined })
    if (body.type === 'REGISTER') return tx.posRegister.create({ data: { organisationId, name: body.name.trim() } })
    return tx.businessLocation.create({ data: { organisationId, type: body.type, name: body.name.trim() } })
  })
}

export async function addEntitledMember(organisationId, accountId) {
  if (typeof accountId !== 'string') throw conflict('INVALID_MEMBER', 'A verified account is required.')
  return prisma.$transaction(async tx => {
    await lockBilling(tx, organisationId)
    const existing = await tx.organisationMembership.findUnique({ where: { organisationId_accountId: { organisationId, accountId } } })
    if (existing) return { id: existing.id, publicId: existing.publicId, role: existing.role, status: existing.status }
    const account = await tx.account.findUnique({ where: { id: accountId } })
    if (!account?.emailVerifiedAt || account.status !== 'ACTIVE') throw conflict('INVALID_MEMBER', 'A verified active account is required.')
    await assertEntitlement(tx, organisationId, { capacity: 'users' })
    return tx.organisationMembership.create({ data: { organisationId, accountId, role: 'STAFF', status: 'PENDING' }, select: { id: true, publicId: true, role: true, status: true } })
  })
}
