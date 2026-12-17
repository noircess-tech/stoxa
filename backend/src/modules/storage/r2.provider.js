import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
let client
function configuration() {
 const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_PRIVATE_BUCKET } = process.env
 if (!/^[a-f0-9]{32}$/i.test(R2_ACCOUNT_ID || '') || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_PRIVATE_BUCKET) throw new Error('R2 storage configuration incomplete')
 client ??= new S3Client({region:'auto',endpoint:`https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,credentials:{accessKeyId:R2_ACCESS_KEY_ID,secretAccessKey:R2_SECRET_ACCESS_KEY}})
 return {client,bucket:R2_PRIVATE_BUCKET}
}
function commandParams(key) {
 if (!/^(accounts|tenants)\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+\/[a-f0-9-]{36}$/.test(key)) throw new Error('Invalid storage key')
 const {client,bucket}=configuration()
 return {client,params:{Bucket:bucket,Key:key}}
}
export async function putPrivateObject(key, body, contentType, options) {
 const {client,params}=commandParams(key)
 await client.send(new PutObjectCommand({...params,Body:body,ContentType:contentType,CacheControl:'private, no-store'}), options)
}
export async function getPrivateObject(key, options) {
 const {client,params}=commandParams(key)
 return client.send(new GetObjectCommand(params), options)
}
export async function deletePrivateObject(key, options) {
 const {client,params}=commandParams(key)
 await client.send(new DeleteObjectCommand(params), options)
}
export async function signPrivateRead(key) {
 const {client,params}=commandParams(key)
 return getSignedUrl(client,new GetObjectCommand(params),{expiresIn:300})
}
