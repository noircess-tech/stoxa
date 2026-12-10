import {useState} from 'react'
import {shareContent} from '../../mobile/native/sharing.js'
export default function ShareButton({content}){const [error,setError]=useState('');return <div><button type="button" onClick={async()=>{setError('');try{await shareContent(content)}catch(e){if(e.name!=='AbortError')setError(e.message)}}}>Share</button>{error&&<p role="alert">{error}</p>}</div>}
