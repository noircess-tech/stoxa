import { createHash } from 'node:crypto'
import { prisma } from '../../config/database.js'
import { AppError, conflict, forbidden, notFound } from '../../utils/AppError.js'
import { assertEntitlement } from '../subscriptions/entitlement.service.js'
import { recordAuditEvent } from '../../services/auditService.js'
import { putPrivateObject, getPrivateObject } from './r2.provider.js'
import { storageEnabled } from './profile-objects.js'
import { assertDocumentKey, assertDocumentModule, documentObjectKey, documentMaxBytes, documentMaxFiles } from './document-policy.js'
const unavailable = () => new AppError('DOCUMENT_STORAGE_UNAVAILABLE','Document storage is not enabled.',503)
const missing = () => notFound('DOCUMENT_NOT_FOUND','Attachment not found.')
const selectPublic = {id:true,name:true,type:true,size:true,category:true,createdAt:true}
const publicDocument = row => Object.fromEntries(Object.keys(selectPublic).map(key=>[key,row[key]]))
const hash = bytes=>createHash('sha256').update(bytes).digest('hex')
export function requireDocumentStorage() {
  if (process.env.DOCUMENT_STORAGE_ENABLED!=='true' || !storageEnabled()) throw unavailable()
}
// The current live business applications do not yet have record-level permission
// models. Restrict the initial module library to organisation owners/admins.
export async function authorizeDocumentScope(tx, context) {
  const {organisationId,accountId,moduleCode}=context
  assertDocumentModule(moduleCode)
  await assertEntitlement(tx,organisationId,{moduleCode})
  const membership=await tx.organisationMembership.findUnique({where:{organisationId_accountId:{organisationId,accountId}},select:{status:true,role:true,organisation:{select:{tenantId:true,isInternal:true}},account:{select:{status:true,emailVerifiedAt:true}}}})
  if (!membership || membership.status!=='ACTIVE' || !['OWNER','ADMIN'].includes(membership.role) || membership.organisation.isInternal || membership.account.status!=='ACTIVE' || !membership.account.emailVerifiedAt) throw forbidden('DOCUMENT_ACCESS_DENIED','You do not have permission to access these documents.')
  if (context.sessionId) {
    const session=await tx.session.findFirst({where:{id:context.sessionId,accountId,portal:'ORGANISATION',kind:'AUTHENTICATED',revokedAt:null,expiresAt:{gt:new Date()}}})
    if (!session || session.accessMode==='ADMIN_PREVIEW') throw forbidden('DOCUMENT_ACCESS_DENIED','You do not have permission to access these documents.')
  }
  return membership.organisation.tenantId
}
const scoped=(context,extra={})=>({organisationId:context.organisationId,moduleCode:context.moduleCode,...extra})
const active=(context,extra={})=>scoped(context,{deletedAt:null,...extra})
async function findActive(tx,context,id) {
  const row=await tx.documentAttachment.findFirst({where:active(context,{id})})
  if (!row) throw missing()
  return row
}
function verifyReplay(row,input,replacedId) {
  if (row.deletedAt || row.checksum!==input.checksum || row.name!==input.name || row.category!==input.category || row.type!==input.type || row.replacedId!==(replacedId||null)) throw conflict('DOCUMENT_OPERATION_CONFLICT','This upload request has already been used. Refresh attachments.')
  return publicDocument(row)
}
async function queue(tx,key,tenantId,moduleCode,delayMs=0) {
  assertDocumentKey(key,tenantId,moduleCode)
  await tx.documentCleanupJob.upsert({where:{objectKey:key},create:{objectKey:key,tenantId,moduleCode,nextAttemptAt:new Date(Date.now()+delayMs)},update:{}})
}
export function createDocumentService({db=prisma,put=putPrivateObject,get=getPrivateObject}={}) {
  const scope=async(tx,context)=>authorizeDocumentScope(tx,context)
  return {
    list: context=>db.$transaction(async tx=>{
      await scope(tx,context)
      return tx.documentAttachment.findMany({where:active(context),select:selectPublic,orderBy:{createdAt:'desc'},take:documentMaxFiles})
    }),
    upload: async(context,input,replacedId=null)=>{
      input={...input,checksum:hash(input.body)}
      const operation= scoped(context,{actorAccountId:context.accountId,operationId:input.operationId})
      const prepared=await db.$transaction(async tx=>{
        const tenantId=await scope(tx,context)
        const replay=await tx.documentAttachment.findFirst({where:operation})
        if (replay) return {replay:verifyReplay(replay,input,replacedId)}
        if (replacedId) await findActive(tx,context,replacedId)
        else if (await tx.documentAttachment.count({where:active(context)})>=documentMaxFiles) throw conflict('DOCUMENT_LIMIT_REACHED','The application document limit has been reached.')
        const key=documentObjectKey(tenantId,context.moduleCode)
        // Queue before PUT, including ambiguous storage/database failures.
        // An hour grace period is far longer than the request lifetime.
        await queue(tx,key,tenantId,context.moduleCode,3600000)
        return {tenantId,key}
      })
      if (prepared.replay) return prepared.replay
      try { await put(prepared.key,input.body,input.type,{abortSignal:AbortSignal.timeout(10000)}) }
      catch { throw new AppError('DOCUMENT_UPLOAD_FAILED','Upload failed. Check your connection and try again.',503) }
      return db.$transaction(async tx=>{
        const tenantId=await scope(tx,context)
        assertDocumentKey(prepared.key,tenantId,context.moduleCode)
        const replay=await tx.documentAttachment.findFirst({where:operation})
        if (replay) return verifyReplay(replay,input,replacedId)
        const old=replacedId?await findActive(tx,context,replacedId):null
        if (!old && await tx.documentAttachment.count({where:active(context)})>=documentMaxFiles) throw conflict('DOCUMENT_LIMIT_REACHED','The application document limit has been reached.')
        if (old) {
          await tx.documentAttachment.update({where:{id:old.id},data:{deletedAt:new Date()}})
          await queue(tx,old.objectKey,tenantId,context.moduleCode)
        }
        const row=await tx.documentAttachment.create({data:{...operation,replacedId:replacedId||null,objectKey:prepared.key,name:input.name,type:input.type,size:input.size,category:input.category,checksum:input.checksum}})
        await tx.documentCleanupJob.delete({where:{objectKey:prepared.key}})
        await recordAuditEvent({tx,action:old?'DOCUMENT_REPLACED':'DOCUMENT_UPLOADED',actorAccountId:context.accountId,organisationId:context.organisationId,details:{documentId:row.id,moduleCode:context.moduleCode}})
        return publicDocument(row)
      })
    },
    read: async(context,id)=>{
      const row=await db.$transaction(async tx=>{
        const tenantId=await scope(tx,context)
        const doc=await findActive(tx,context,id)
        assertDocumentKey(doc.objectKey,tenantId,context.moduleCode)
        return doc
      })
      let bytes
      try {
        const object=await get(row.objectKey,{abortSignal:AbortSignal.timeout(10000)})
        if (object.ContentLength!==row.size || row.size>documentMaxBytes) throw new Error('Invalid object size')
        bytes=Buffer.from(await object.Body.transformToByteArray())
        if (bytes.length!==row.size || hash(bytes)!==row.checksum) throw new Error('Invalid object integrity')
      } catch { throw new AppError('DOCUMENT_READ_FAILED','Unable to retrieve the attachment.',503) }
      return {...publicDocument(row),bytes}
    },
    remove: (context,id)=>db.$transaction(async tx=>{
      const tenantId=await scope(tx,context)
      const row=await tx.documentAttachment.findFirst({where:scoped(context,{id})})
      if (!row) throw missing()
      if (row.deletedAt) return
      await tx.documentAttachment.update({where:{id:row.id},data:{deletedAt:new Date()}})
      await queue(tx,row.objectKey,tenantId,context.moduleCode)
      await recordAuditEvent({tx,action:'DOCUMENT_DELETED',actorAccountId:context.accountId,organisationId:context.organisationId,details:{documentId:id,moduleCode:context.moduleCode}})
    }),
  }
}
