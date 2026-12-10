import { useEffect, useState } from 'react'
import { authenticatedFetch } from '../../services/apiClient.js'
import { sessionEpoch } from '../../modules/sessions/services/sessionEvents.js'
import { isNative } from '../platform.js'
export function useProtectedImage(path, accountKey) {
 const [loaded,setLoaded]=useState(null)
 useEffect(()=>{
  if (!isNative || !accountKey || !/^\/api\/auth\/organisation\/profile-photo(?:\?v=[a-f0-9-]+)?$/.test(path || '')) return
  const controller=new AbortController()
  const epoch=sessionEpoch()
  let url
  authenticatedFetch(path,{signal:controller.signal,cache:'no-store'}).then(async response=>{
   if (!response.ok || response.headers.get('Content-Type')?.split(';')[0] !== 'image/webp') return
   const blob=await response.blob()
   if(controller.signal.aborted || epoch!==sessionEpoch() || blob.size>2*1024*1024) return
   url=URL.createObjectURL(blob)
   setLoaded({path,accountKey,epoch,url})
  }).catch(()=>{})
  return ()=>{controller.abort();if(url) URL.revokeObjectURL(url)}
 },[path,accountKey])
 if(!isNative) return path
 return loaded?.path===path && loaded.accountKey===accountKey && loaded.epoch===sessionEpoch()?loaded.url:null
}
