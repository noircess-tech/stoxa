import { it } from 'node:test'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { readdir,readFile } from 'node:fs/promises'

it('upgrades a populated pre-R2 production-shaped schema without losing existing business records',async()=>{
 const db=new PGlite()
 const root=new URL('../../prisma/migrations/',import.meta.url)
 const names=(await readdir(root,{withFileTypes:true})).filter(entry=>entry.isDirectory()).map(entry=>entry.name).sort()
 async function apply(name){
  const sql=await readFile(new URL(name+'/migration.sql',root),'utf8')
  if(name==='20261130120000_trial_pending_and_active_trial'){
   const split=sql.indexOf('UPDATE "Subscription"')
   await db.exec(sql.slice(0,split));await db.exec(sql.slice(split))
  }else await db.exec(sql)
 }
 try{
  for(const name of names.filter(name=>name<'20261210120000'))await apply(name)
  const one=async(sql,params=[]) => (await db.query(sql,params)).rows[0]
  const account=await one('INSERT INTO "Account" ("email","status","emailVerifiedAt","updatedAt") VALUES ($1,\'ACTIVE\',now(),now()) RETURNING "id","publicId"',['migration-owner@example.test'])
  const org=await one('INSERT INTO "Organisation" ("name") VALUES ($1) RETURNING "id","publicId","tenantId"',['Migration organisation'])
  const membership=await one('INSERT INTO "OrganisationMembership" ("organisationId","accountId","role","status") VALUES ($1,$2,\'OWNER\',\'ACTIVE\') RETURNING "id","publicId"',[org.id,account.id])
  const plan=await one('INSERT INTO "SubscriptionPlan" ("code","name","currency","monthlyPriceMinor","annualDiscountBps","includedUsers") VALUES (\'STARTER\',\'Starter\',\'KES\',100,0,5) RETURNING "id"')
  const sub=await one('INSERT INTO "Subscription" ("organisationId","planId","billingCycle","status","currentPeriodEnd") VALUES ($1,$2,\'MONTHLY\',\'ACTIVE\',now()+interval \'1 day\') RETURNING "id"',[org.id,plan.id])
  const payment=await one('INSERT INTO "PaymentAttempt" ("subscriptionId","method","status","amountMinor","currency","idempotencyKey") VALUES ($1,\'CARD\',\'CONFIRMED\',100,\'KES\',\'migration-test\') RETURNING "id"',[sub.id])
  const admin=await one('INSERT INTO "PlatformRoleAssignment" ("accountId","role","photo","photoType","activatedAt") VALUES ($1,\'SUPER_ADMIN\',decode(\'cafebabe\',\'hex\'),\'image/webp\',now()) RETURNING "adminId"',[account.id])
  const audit=await one('INSERT INTO "AuditEvent" ("actorAccountId","actorAdminId","portal","action") VALUES ($1,$2,\'PLATFORM\',\'MIGRATION_FIXTURE\') RETURNING "id"',[account.id,admin.adminId])
  await db.query('INSERT INTO "AccountProfilePhoto" ("accountId","image") VALUES ($1,decode(\'deadbeef\',\'hex\'))',[account.id])
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated; GRANT SELECT ON "AccountProfilePhoto" TO anon,authenticated;')
  for(const name of names.filter(name=>name>='20261210120000'))await apply(name)
  assert.deepEqual(await one('SELECT "id","publicId" FROM "Account" WHERE "id"=$1',[account.id]),account)
  assert.deepEqual(await one('SELECT "id","publicId","tenantId" FROM "Organisation" WHERE "id"=$1',[org.id]),org)
  assert.deepEqual(await one('SELECT "id","publicId" FROM "OrganisationMembership" WHERE "id"=$1',[membership.id]),membership)
  assert.equal((await one('SELECT "status" FROM "Subscription" WHERE "id"=$1',[sub.id])).status,'ACTIVE')
  assert.equal((await one('SELECT "status" FROM "PaymentAttempt" WHERE "id"=$1',[payment.id])).status,'CONFIRMED')
  const changed=await one('SELECT "adminId",encode("photo",\'hex\') AS photo,"photoObjectKey" FROM "PlatformRoleAssignment" WHERE "accountId"=$1',[account.id])
  assert.match(changed.adminId,/^ADM-[A-Z0-9]{8}$/)
  assert.equal(changed.photo,'cafebabe');assert.equal(changed.photoObjectKey,null)
  assert.equal((await one('SELECT "adminId" FROM "LegacyAdminIdentifier" WHERE "legacyId"=$1',[admin.adminId])).adminId,changed.adminId)
  assert.equal((await one('SELECT "actorAdminId" FROM "AuditEvent" WHERE "id"=$1',[audit.id])).actorAdminId,admin.adminId)
  assert.deepEqual(await one('SELECT encode("image",\'hex\') AS image,"objectKey" FROM "AccountProfilePhoto" WHERE "accountId"=$1',[account.id]),{image:'deadbeef',objectKey:null})
  assert.equal((await one("SELECT has_table_privilege('anon','\"AccountProfilePhoto\"','SELECT') AS granted")).granted,false)
  assert.equal((await one("SELECT relrowsecurity FROM pg_class WHERE oid='\"AccountProfilePhoto\"'::regclass")).relrowsecurity,true)
  await assert.rejects(db.query('UPDATE "PlatformRoleAssignment" SET "adminId"=$1 WHERE "accountId"=$2',['ADM-AAAAAAAA',account.id]),/immutable/i)
 }finally{await db.close()}
})
