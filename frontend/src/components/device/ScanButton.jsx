import { useState } from 'react'
import BarcodeScanner from './BarcodeScanner.jsx'
export default function ScanButton({onScan,children='Scan barcode'}) {
 const [open,setOpen]=useState(false)
 return open?<BarcodeScanner onClose={()=>setOpen(false)} onScan={async result=>{await onScan(result);setOpen(false)}}/>:<button type="button" className="workspace-button-secondary min-h-11 rounded-control border px-4 text-sm" onClick={()=>setOpen(true)}>{children}</button>
}
