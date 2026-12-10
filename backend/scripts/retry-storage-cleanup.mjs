import { prisma } from '../src/config/database.js'
import { retryDocumentCleanup } from '../src/modules/storage/document-cleanup.js'
import { retryStorageCleanup } from '../src/modules/storage/storage-cleanup.js'
import { storageEnabled } from '../src/modules/storage/profile-objects.js'
try {
 if (!process.argv.includes('--apply') || process.env.STORAGE_CLEANUP_ENABLED!=='true' || !process.argv.includes('--r2-verified') || ((process.env.R2_PRIVATE_BUCKET!=='stoxa-private-preview'||process.env.VERCEL_ENV==='production')&&!process.argv.includes('--confirm-production'))) throw new Error('Cleanup requires verified R2, enabled worker, --apply --r2-verified and explicit production confirmation.')
 if (!storageEnabled()) throw new Error('R2 configuration required')
 console.log({profiles:await retryStorageCleanup({limit:100,budgetMs:60000}),documents:await retryDocumentCleanup({limit:100,budgetMs:60000})})
} finally { await prisma.$disconnect() }
