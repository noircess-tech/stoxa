import { useEffect, useMemo, useState, useContext } from 'react'
import FileUploader from '../../../../components/device/FileUploader.jsx'
import { useReconnect } from '../../../../components/device/useReconnect.js'
import { useDevice } from '../../../../components/device/useDevice.js'
import { AuthContext } from '../../../../context/AuthContext.jsx'
import { createDocumentAdapter } from '../../services/documentApi.js'
const categories=[{id:'general',label:'General document'},{id:'invoice',label:'Invoice'},{id:'receipt',label:'Receipt'},{id:'supporting',label:'Supporting document'}]
export default function ModuleDocuments({organisationId,moduleCode}) {
  const {state:auth={}}=useContext(AuthContext)??{}
  const {isOnline}=useDevice()
  const adapter=useMemo(()=>createDocumentAdapter(organisationId,moduleCode,auth.csrfToken),[organisationId,moduleCode,auth.csrfToken])
  const [result,setResult]=useState(null),[attempt,setAttempt]=useState(0)
  const refresh=()=>setAttempt(value=>value+1)
  useReconnect(Boolean(result?.error),refresh)
  useEffect(()=>{
    if(!auth.csrfToken) return
    const controller=new AbortController()
    adapter.list(controller.signal).then(items=>{
      if(!controller.signal.aborted) setResult({items:Array.isArray(items)?items:[]})
    },error=>{if(!controller.signal.aborted)setResult({error:error.message,disabled:error.code==='DOCUMENT_STORAGE_UNAVAILABLE',forbidden:error.status===403})})
    return()=>controller.abort()
  },[adapter,attempt,auth.csrfToken])
  if(!auth.csrfToken) return null
  if(result?.disabled||result?.forbidden)return null
  if(!result)return <p role="status" className="text-sm">Loading application documents…</p>
  if(result.error)return <section className="workspace-frame rounded-panel p-4"><h3 className="font-semibold">Application documents</h3><p role="alert">{result.error}</p><button type="button" disabled={!isOnline} onClick={refresh} className="workspace-button-secondary min-h-11 rounded-control border px-3">Try again</button></section>
  return <div className="workspace-frame rounded-panel p-4 sm:p-5">
    <p className="mb-3 text-xs">Private application library for organisation owners and administrators. Documents are not attached to individual business records yet.</p>
    <FileUploader title="Application documents" attachments={result.items} adapter={adapter} onChanged={refresh} categories={categories} accept="application/pdf,image/jpeg,image/png,image/webp,text/plain,text/csv" maxBytes={2*1024*1024} maxFiles={20}/>
  </div>
}
