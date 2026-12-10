import { useEffect, useRef, useState } from 'react'
import { scanBarcode } from '../../mobile/native/barcode.js'
import { isNative } from '../../mobile/platform.js'
export default function BarcodeScanner({ onScan, onClose }) {
 const video=useRef(null), task=useRef(null)
 const [value,setValue]=useState(''), [error,setError]=useState(''), [busy,setBusy]=useState(false)
 useEffect(()=>()=>task.current?.abort(),[])
 async function run(manual=false) {
 if(task.current)return
 const controller=new AbortController(); task.current=controller; setBusy(true);setError('')
 try { const result=manual?{value:value.trim(),format:'manual'}:await scanBarcode({video:video.current,signal:controller.signal}); if(result?.value&&!controller.signal.aborted)await onScan(result) }
 catch(e){if(!controller.signal.aborted)setError(e.message)}
 finally{task.current=null;if(!controller.signal.aborted)setBusy(false)}
 }
 return <section aria-label="Barcode scanner" className="space-y-3">{!isNative&&<video ref={video} muted playsInline className="w-full rounded-xl"/>}<button type="button" disabled={busy} onClick={()=>run()}>Start camera scan</button><label>Barcode<input value={value} maxLength={512} onChange={e=>setValue(e.target.value)}/></label><button type="button" disabled={busy||!value.trim()} onClick={()=>run(true)}>Use barcode</button>{error&&<p role="alert">{error}</p>}<button type="button" onClick={()=>{task.current?.abort();onClose?.()}}>Close</button></section>
}
