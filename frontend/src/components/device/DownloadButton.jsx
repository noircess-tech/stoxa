import {useState} from 'react'
import {saveTemporaryFile} from '../../mobile/native/files.js'
import {shareContent} from '../../mobile/native/sharing.js'
export default function DownloadButton({getFile,filename}){const [busy,setBusy]=useState(false),[error,setError]=useState('');return <div><button type="button" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{const file=await saveTemporaryFile(await getFile(),filename);if(file)await shareContent({title:filename,files:[file.uri]})}catch(e){setError(e.message)}finally{setBusy(false)}}}>Download</button>{error&&<p role="alert">{error}</p>}</div>}
