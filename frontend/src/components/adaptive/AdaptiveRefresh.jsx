import {useRef,useState} from 'react'
export default function AdaptiveRefresh({onRefresh,children,label='Refresh'}){
 const start=useRef(null),running=useRef(false),[busy,setBusy]=useState(false),[error,setError]=useState('')
 async function refresh(){if(running.current)return;running.current=true;setBusy(true);setError('');try{await onRefresh()}catch{setError('Refresh failed. Try again.')}finally{running.current=false;setBusy(false)}}
 return <section onTouchStart={e=>{start.current=window.scrollY===0?e.touches[0].clientY:null}} onTouchCancel={()=>{start.current=null}} onTouchEnd={e=>{if(start.current!==null&&e.changedTouches[0].clientY-start.current>90&&window.scrollY===0)refresh();start.current=null}}><button type="button" disabled={busy} onClick={refresh} className="min-h-11">{busy?'Refreshing…':label}</button>{error&&<p role="alert">{error}</p>}{children}</section>
}
