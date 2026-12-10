import { badRequest, forbidden } from '../../utils/AppError.js'
import { tenantObjectKey } from './storage.keys.js'
import sharp from 'sharp'

export const documentModules = Object.freeze(['PROCUREMENT','INVENTORY','FINANCE','SRM','PRODUCT','WAREHOUSE','SALES','CRM','POINT_OF_SALE','LOGISTICS','HUMAN_RESOURCES','PROJECT'])
export const documentCategories = Object.freeze(['general','invoice','receipt','supporting'])
export const documentMaxBytes = 2*1024*1024
export const documentMaxFiles = 20
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
export function assertDocumentModule(code) {
  if (!documentModules.includes(code)) throw forbidden('MODULE_NOT_INCLUDED','This application does not support document storage.')
  return code
}
export function documentObjectKey(tenantId, code) {
  return tenantObjectKey(tenantId, 'documents-'+assertDocumentModule(code))
}
export function assertDocumentKey(key, tenantId, code) {
  const prefix='tenants/'+tenantId+'/documents-'+assertDocumentModule(code)+'/'
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(tenantId) || typeof key !== 'string' || !key.startsWith(prefix) || !uuid.test(key.slice(prefix.length))) throw new Error('Invalid document object scope.')
}
export async function validateDocument(file, fields={}) {
  if (!file?.buffer?.length || file.buffer.length>documentMaxBytes) throw badRequest('DOCUMENT_SIZE_INVALID','Choose a non-empty file up to 2 MB.')
  const name=(file.originalname||'').normalize('NFC')
  if (!name || name.length>128 || /[\\/\u0000-\u001f\u007f]/.test(name) || name==='.' || name==='..') throw badRequest('DOCUMENT_NAME_INVALID','Choose a valid filename.')
  if (!uuid.test(fields.operationId||'') || !documentCategories.includes(fields.category)) throw badRequest('DOCUMENT_METADATA_INVALID','Choose a category and valid upload request.')
  const body=file.buffer, type=file.mimetype
  const ext=name.toLowerCase().split('.').pop()
  let valid=false
  if (type==='application/pdf' && ext==='pdf') valid=body.subarray(0,5).toString()==='%PDF-' && body.subarray(Math.max(0,body.length-1024)).includes(Buffer.from('%%EOF'))
  else if (['image/jpeg','image/png','image/webp'].includes(type) && ({'image/jpeg':['jpg','jpeg'],'image/png':['png'],'image/webp':['webp']}[type]).includes(ext)) {
    try {
      const image=sharp(body,{limitInputPixels:16000000,failOn:'error'})
      const meta=await image.metadata()
      valid=meta.format===({'image/jpeg':'jpeg','image/png':'png','image/webp':'webp'}[type]) && !((meta.pages||1)>1)
      if (valid) await image.raw().toBuffer()
    } catch { valid=false }
  } else if (type==='text/plain' && ext==='txt' || type==='text/csv' && ext==='csv') {
    try { valid=!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(new TextDecoder('utf-8',{fatal:true}).decode(body)) } catch {}
  }
  if (!valid) throw badRequest('DOCUMENT_FORMAT_INVALID','Use a valid PDF, JPG, PNG, WebP, TXT or CSV document.')
  return {name,type,size:body.length,category:fields.category,operationId:fields.operationId,body}
}
