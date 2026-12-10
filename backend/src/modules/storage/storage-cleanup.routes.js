import { Router } from 'express'
import { timingSafeEqual } from 'node:crypto'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { storageEnabled } from './profile-objects.js'
import { retryStorageCleanup } from './storage-cleanup.js'
const router=Router()
router.get('/run',asyncHandler(async(req,res)=>{
  res.set('Cache-Control','no-store')
  const secret=process.env.CRON_SECRET
  const provided=Buffer.from(req.get('authorization')??'')
  const expected=Buffer.from('Bearer '+secret)
  if(!secret||secret.length<32||provided.length!==expected.length||!timingSafeEqual(provided,expected)) return res.status(401).json({code:'UNAUTHORIZED'})
  if(process.env.STORAGE_CLEANUP_ENABLED!=='true'||!storageEnabled()) return res.status(503).json({code:'STORAGE_CLEANUP_DISABLED'})
  res.json(await retryStorageCleanup())
}))
export default router
