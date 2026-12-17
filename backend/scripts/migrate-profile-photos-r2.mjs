import 'dotenv/config'
import { prisma } from '../src/config/database.js'
import { storageEnabled } from '../src/modules/storage/profile-objects.js'
import { verifyR2Connection } from '../src/modules/storage/r2-diagnostic.js'
import { migrateProfilePhotos, verifyMigratedPhotos } from '../src/modules/storage/profile-migration.js'
const apply=process.argv.includes('--apply'), verify=process.argv.includes('--verify-only')
const production=process.env.R2_PRIVATE_BUCKET!=='stoxa-private-preview'||process.env.VERCEL_ENV==='production'||process.env.NODE_ENV==='production'
try {
 if(apply&&verify)throw new Error('Choose migration or verification, not both.')
 if((apply||verify)&&production&&!process.argv.includes('--confirm-production'))throw new Error('Explicit --confirm-production is required.')
 if(apply&&(!process.argv.includes('--backup-confirmed')||!process.argv.includes('--compatible-backend-deployed')))throw new Error('Confirm a verified database backup and the R2-compatible backend deployment before migration.')
 if(apply||verify) {
  if(!storageEnabled())throw new Error('R2 configuration required.')
  console.log('R2 connectivity:',await verifyR2Connection())
 }
 if(!verify)console.log('Profile migration:',await migrateProfilePhotos({db:prisma,apply}))
 if(apply||verify) {
  const results=await verifyMigratedPhotos({db:prisma})
  console.log('Profile verification:',results)
  if(Object.values(results).some(result=>result.failed||result.pending))process.exitCode=1
 }
} catch(error) {
 // Never emit Prisma connection strings, raw records, SDK request internals or credentials.
 console.error('Migration stopped:',error.message?.startsWith('R2 diagnostic cleanup failed.')?error.message:'Check backup, schema, environment, storage and migration prerequisites.')
 process.exitCode=1
} finally { await prisma.$disconnect() }
