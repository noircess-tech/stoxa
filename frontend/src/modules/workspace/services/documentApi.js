import { authenticatedFetch } from '../../../services/apiClient.js'
import { notifySessionExpired, sessionEpoch } from '../../sessions/services/sessionEvents.js'
import { isOnboardingPreview } from '../../onboarding-preview/previewConfig.js'
const MAX_BYTES=2*1024*1024
export function createDocumentAdapter(organisationId,moduleCode,csrfToken) {
  const base='/api/organisations/'+encodeURIComponent(organisationId)+'/documents/'+encodeURIComponent(moduleCode)
  async function call(suffix,{method='GET',body,signal}={}) {
    if(isOnboardingPreview || /^\/demo(?:\/|$)/.test(window.location.pathname)) throw new Error('Live document storage is not available in a demo.')
    const epoch=sessionEpoch()
    const timeout=AbortSignal.timeout(25000)
    let response
    try {
      response=await authenticatedFetch(base+suffix,{method,credentials:'include',cache:'no-store',headers:method==='POST'?{'X-CSRF-Token':csrfToken}:{},body,signal:signal?AbortSignal.any([signal,timeout]):timeout})
    } catch(cause) {
      if(signal?.aborted) throw cause
      throw new Error('Document service could not be reached. Check your connection and retry.')
    }
    if(epoch!==sessionEpoch()) throw new Error('Your session changed. Sign in again.')
    if(response.status===401) notifySessionExpired(epoch)
    if(!response.ok) {
      const result=await response.json().catch(()=>null)
      throw Object.assign(new Error(typeof result?.message==='string'?result.message:'Document operation failed. Try again.'),{status:response.status,code:result?.code})
    }
    return response
  }
  async function upload(file,{category,operationId,signal},id) {
    const body=new FormData()
    body.set('category',category);body.set('operationId',operationId);body.set('file',file)
    const response=await call(id?'/'+encodeURIComponent(id)+'/replace':'',{method:'POST',body,signal})
    return (await response.json()).attachment
  }
  return {
    list:async signal=>(await (await call('',{signal})).json()).attachments,
    upload:(file,options)=>upload(file,options),
    replace:(id,file,options)=>upload(file,options,id),
    read:async(id,{signal}={})=>{
      const response=await call('/'+encodeURIComponent(id)+'/content',{signal})
      const size=Number(response.headers.get('content-length'))
      if(size>MAX_BYTES) throw new Error('Attachment exceeds the permitted size.')
      const blob=await response.blob()
      if(!blob.size||blob.size>MAX_BYTES) throw new Error('Invalid attachment size.')
      return blob.slice(0,blob.size,blob.type.split(';')[0])
    },
    remove:async(id,{signal}={})=>{await call('/'+encodeURIComponent(id)+'/remove',{method:'POST',signal})},
  }
}
