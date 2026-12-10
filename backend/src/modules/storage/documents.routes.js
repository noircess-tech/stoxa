import { Router } from 'express'
import multer from 'multer'
import { authenticate, requireSessionKind } from '../../middleware/authenticate.js'
import { requireOrganisation, requireRole } from '../../middleware/requireOrganisation.js'
import { csrfProtection } from '../../middleware/csrf.js'
import { createRateLimiter } from '../../middleware/rateLimiter.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { badRequest } from '../../utils/AppError.js'
import { createDocumentService, requireDocumentStorage } from './documents.service.js'
import { documentMaxBytes, validateDocument } from './document-policy.js'
export function createDocumentRoutes({service=createDocumentService(),enabled=requireDocumentStorage}={}) {
  const router=Router({mergeParams:true})
  const limiter=createRateLimiter({scope:'documents:mutations',windowMs:60000,max:15,key:req=>req.account.id})
  const parse=multer({storage:multer.memoryStorage(),limits:{fileSize:documentMaxBytes,files:1,fields:2,parts:3,fieldSize:128}}).single('file')
  const multipart=(req,res,next)=>parse(req,res,error=>error?next(badRequest('DOCUMENT_UPLOAD_INVALID','Choose one supported file up to 2 MB.')):next())
  const context=req=>({organisationId:req.organisation.id,accountId:req.account.id,sessionId:req.session.id,moduleCode:req.params.moduleCode})
  router.use(authenticate,requireSessionKind('AUTHENTICATED'),requireOrganisation(),requireRole('ADMIN'),(req,res,next)=>{
    res.set('Cache-Control','private, no-store')
    try { enabled(); next() } catch(error) { next(error) }
  })
  router.get('/',asyncHandler(async(req,res)=>res.json({attachments:await service.list(context(req))})))
  router.post('/',csrfProtection,limiter,multipart,asyncHandler(async(req,res)=>res.status(201).json({attachment:await service.upload(context(req),await validateDocument(req.file,req.body))})))
  router.post('/:documentId/replace',csrfProtection,limiter,multipart,asyncHandler(async(req,res)=>res.json({attachment:await service.upload(context(req),await validateDocument(req.file,req.body),req.params.documentId)})))
  router.get('/:documentId/content',asyncHandler(async(req,res)=>{
    const file=await service.read(context(req),req.params.documentId)
    res.set('X-Content-Type-Options','nosniff').attachment(file.name).type(file.type).send(file.bytes)
  }))
  router.post('/:documentId/remove',csrfProtection,limiter,asyncHandler(async(req,res)=>{await service.remove(context(req),req.params.documentId);res.status(204).end()}))
  return router
}
export default createDocumentRoutes()
