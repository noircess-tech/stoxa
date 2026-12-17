import 'dotenv/config'
import pg from 'pg'
import { readdir,readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const dbUrl=process.env.DATABASE_URL
if(!dbUrl) {console.error('DATABASE_URL must be securely configured.');process.exit(1)}
const client=new pg.Client({connectionString:dbUrl,connectionTimeoutMillis:10000,statement_timeout:30000})
try {
 await client.connect()
 await client.query('BEGIN READ ONLY')
 const root=new URL('../prisma/migrations/',import.meta.url)
 const names=(await readdir(root,{withFileTypes:true})).filter(entry=>entry.isDirectory()).map(entry=>entry.name).sort()
 const ledger=(await client.query("SELECT to_regclass('\"_prisma_migrations\"') IS NOT NULL AS present")).rows[0].present
 if(!ledger)throw new Error('Prisma migration history is missing. Do not automatically baseline or reset.')
 const rows=(await client.query('SELECT migration_name,checksum,finished_at,rolled_back_at FROM "_prisma_migrations"')).rows
 const applied=new Map(rows.filter(row=>row.finished_at&&!row.rolled_back_at).map(row=>[row.migration_name,row.checksum]))
 const failed=rows.filter(row=>!row.finished_at&&!row.rolled_back_at).map(row=>row.migration_name)
 const modified=[]
 for(const name of names.filter(name=>applied.has(name))) {
  const sql=await readFile(new URL(name+'/migration.sql',root),'utf8')
  const variants=[sql,sql.replace(/\r\n/g,'\n'),sql.replace(/\r?\n/g,'\r\n')]
  if(!variants.some(value=>createHash('sha256').update(value).digest('hex')===applied.get(name)))modified.push(name)
 }
 const pending=names.filter(name=>!applied.has(name))
 const unknown=[...applied.keys()].filter(name=>!names.includes(name))
 const counts={}
 for(const table of ['Account','Organisation','OrganisationMembership','Subscription','PaymentAttempt','PlatformRoleAssignment','AccountProfilePhoto']) {
  const exists=(await client.query('SELECT to_regclass($1) IS NOT NULL AS present',['"'+table+'"'])).rows[0].present
  if(exists)counts[table]=Number((await client.query('SELECT count(*)::text AS count FROM "'+table+'"')).rows[0].count)
 }
 console.log(JSON.stringify({mode:'read-only',applied:applied.size,pending,failed,modified,unknown,recordCounts:counts},null,2))
 if(failed.length||modified.length||unknown.length)process.exitCode=1
} catch {
 console.error('Read-only migration preflight failed. Verify database access and migration history; no changes applied.')
 process.exitCode=1
} finally {await client.end().catch(()=>{})}
