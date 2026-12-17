import { it, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { prisma } from '../../src/config/database.js'
import { allocateScopedIdentifier } from '../../src/modules/identifiers/identifier.service.js'
import { presentAccount, presentMembership } from '../../src/modules/authentication/session.view.js'

const orgs = [], accounts = []
async function fixture() {
  const org = await prisma.organisation.create({ data: { name: `identifier-${randomUUID()}` } })
  orgs.push(org.id)
  return org
}
after(async () => {
  await prisma.posRegister.deleteMany({ where: { organisationId: { in: orgs } } })
  await prisma.organisation.deleteMany({ where: { id: { in: orgs } } })
  await prisma.account.deleteMany({ where: { id: { in: accounts } } })
  await prisma.$disconnect()
})
it('generates UUIDv7 internal IDs and unique persisted random display IDs in the database', async () => {
  const org = await fixture()
  const account = await prisma.account.create({ data: { email: `${randomUUID()}@example.com` } }); accounts.push(account.id)
  const membership = await prisma.organisationMembership.create({ data: { organisationId: org.id, accountId: account.id, role: 'OWNER', status: 'ACTIVE' } })
  for (const row of [org, account, membership]) assert.match(row.id, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  assert.match(org.publicId, /^ORG-[A-Z0-9]{8}$/); assert.match(org.tenantId, /^TNT-[A-Z0-9]{8}$/)
  assert.match(account.publicId, /^ACC-[A-Z0-9]{8}$/); assert.match(membership.publicId, /^MBR-[A-Z0-9]{8}$/)
  assert.equal((await prisma.organisation.findUnique({ where: { id: org.id } })).publicId, org.publicId)
  assert.equal(presentAccount(account).publicId, account.publicId)
  const view = presentMembership({ ...membership, organisation: org })
  assert.equal(view.organisationPublicId, org.publicId); assert.equal(view.tenantId, org.tenantId)
  assert.equal(view.publicId, membership.publicId)
  const [{ count }] = await prisma.$queryRaw`SELECT count(DISTINCT stoxa_random_identifier('ACC'))::int AS count FROM generate_series(1,500)`
  assert.equal(count, 500)
})
it('allocates branch/register numbers per organisation, independently, and never reuses deleted numbers', async () => {
  const a = await fixture(), b = await fixture()
  const branch = org => prisma.businessLocation.create({ data: { organisationId: org.id, name: 'branch', type: 'BRANCH' } })
  const first = await branch(a)
  assert.equal(first.publicId, 'BRN-0001'); assert.equal((await branch(b)).publicId, 'BRN-0001')
  const concurrent = await Promise.all(Array.from({ length: 8 }, () => branch(a)))
  assert.deepEqual(concurrent.map(r => r.publicId).sort(), Array.from({ length: 8 }, (_, i) => `BRN-${String(i + 2).padStart(4, '0')}`))
  await prisma.businessLocation.delete({ where: { id: first.id } })
  assert.equal((await branch(a)).publicId, 'BRN-0010')
  assert.equal((await prisma.posRegister.create({ data: { organisationId: a.id, name: 'till' } })).publicId, 'REG-0001')
  const warehouse = await prisma.businessLocation.create({ data: { organisationId: a.id, name: 'warehouse', type: 'WAREHOUSE' } })
  assert.equal(warehouse.publicId, null) // No approved warehouse prefix: do not invent one.
})
it('reserves future department/team/employee IDs transactionally, rolls back failed allocations and rejects overflow', async () => {
  const org = await fixture()
  for (const [kind, expected] of [['DEPARTMENT','DPT-0001'],['TEAM','TEM-0001'],['EMPLOYEE','EMP-000001']]) {
    assert.equal(await prisma.$transaction(tx => allocateScopedIdentifier(tx, org.id, kind)), expected)
  }
  await assert.rejects(prisma.$transaction(async tx => { await allocateScopedIdentifier(tx, org.id, 'TEAM'); throw new Error('rollback') }))
  assert.equal(await prisma.$transaction(tx => allocateScopedIdentifier(tx, org.id, 'TEAM')), 'TEM-0002')
  await prisma.identifierCounter.update({ where: { organisationId_kind: { organisationId: org.id, kind: 'BRN' } }, data: { lastValue: 9999 } }).catch(async () => {
    await prisma.identifierCounter.create({ data: { organisationId: org.id, kind: 'BRN', lastValue: 9999 } })
  })
  await assert.rejects(prisma.$transaction(tx => allocateScopedIdentifier(tx, org.id, 'BRANCH')), /exhausted/)
  await assert.rejects(prisma.$transaction(tx => allocateScopedIdentifier(tx, org.id, 'UNAPPROVED')), /approved/)
})
it('rejects caller-supplied display IDs, renaming, tenant moves and branch type conversion', async () => {
  const org = await fixture(), other = await fixture()
  await assert.rejects(prisma.$transaction(tx => tx.organisation.create({ data: { name: 'spoof', publicId: 'ORG-AAAAAAAA' } })), /generated/)
  await assert.rejects(prisma.$transaction(tx => tx.organisation.update({ where: { id: org.id }, data: { tenantId: 'TNT-AAAAAAAA' } })), /immutable/)
  const branch = await prisma.businessLocation.create({ data: { organisationId: org.id, name: 'branch', type: 'BRANCH' } })
  await assert.rejects(prisma.$transaction(tx => tx.businessLocation.update({ where: { id: branch.id }, data: { publicId: 'BRN-9999' } })), /immutable/)
  await assert.rejects(prisma.$transaction(tx => tx.businessLocation.update({ where: { id: branch.id }, data: { organisationId: other.id } })), /move/)
  await assert.rejects(prisma.$transaction(tx => tx.businessLocation.update({ where: { id: branch.id }, data: { type: 'WAREHOUSE' } })), /type/)
  assert.equal((await prisma.businessLocation.update({ where: { id: branch.id }, data: { name: 'renamed' } })).publicId, branch.publicId)
})

it('backfills legacy records without changing primary/foreign keys and continues scoped sequences', async () => {
  const { PGlite } = await import('@electric-sql/pglite')
  const { readdir, readFile } = await import('node:fs/promises')
  const db = new PGlite()
  try {
    const root = new URL('../../prisma/migrations/', import.meta.url)
    const current = '20261203000000_backend_identifiers'
    for (const name of (await readdir(root)).sort()) {
      if (name.endsWith('.toml') || name >= current) continue
      const sql = await readFile(new URL(`${name}/migration.sql`, root), 'utf8')
      if (name === '20261130120000_trial_pending_and_active_trial') {
        const split = sql.indexOf('UPDATE "Subscription"')
        await db.exec(sql.slice(0, split)); await db.exec(sql.slice(split))
      } else await db.exec(sql)
    }
    await db.exec(`INSERT INTO "Account"("id","email","updatedAt") VALUES ('legacy-account','legacy@example.com',now());
      INSERT INTO "Organisation"("id","name") VALUES ('legacy-org','Legacy');
      INSERT INTO "OrganisationMembership"("id","organisationId","accountId","role","status") VALUES ('legacy-member','legacy-org','legacy-account','OWNER','ACTIVE');
      INSERT INTO "BusinessLocation"("id","organisationId","name","type") VALUES ('legacy-branch','legacy-org','Branch','BRANCH');
      INSERT INTO "PosRegister"("id","organisationId","name") VALUES ('legacy-register','legacy-org','Register');`)
    await db.exec(await readFile(new URL(`${current}/migration.sql`, root), 'utf8'))
    const { rows: [org] } = await db.query('SELECT * FROM "Organisation"')
    assert.equal(org.id, 'legacy-org'); assert.match(org.publicId, /^ORG-[A-Z0-9]{8}$/)
    const { rows: [member] } = await db.query('SELECT * FROM "OrganisationMembership"')
    assert.equal(member.accountId, 'legacy-account'); assert.equal(member.organisationId, 'legacy-org')
    assert.match(member.publicId, /^MBR-[A-Z0-9]{8}$/)
    const { rows: [branch] } = await db.query('SELECT * FROM "BusinessLocation"')
    assert.equal(branch.id, 'legacy-branch'); assert.equal(branch.publicId, 'BRN-0001')
    const { rows: [next] } = await db.query(`INSERT INTO "BusinessLocation"("organisationId","name","type") VALUES ('legacy-org','Next','BRANCH') RETURNING *`)
    assert.equal(next.publicId, 'BRN-0002'); assert.match(next.id, /^[0-9a-f-]{14}7/)
  } finally { await db.close() }
})
