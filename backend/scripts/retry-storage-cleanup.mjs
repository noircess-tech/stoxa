import { prisma } from '../src/config/database.js'
import { retryStorageCleanup } from '../src/modules/storage/storage-cleanup.js'
import { storageEnabled } from '../src/modules/storage/profile-objects.js'
try {
 if (!storageEnabled()) throw new Error('R2 configuration required')
 console.log(await retryStorageCleanup({limit:100,budgetMs:120000}))
} finally { await prisma.$disconnect() }
