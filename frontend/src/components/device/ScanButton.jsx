import { useState } from 'react'
import BarcodeScanner from './BarcodeScanner.jsx'
export default function ScanButton({onScan,children='Scan barcode'}) {
 const [open,setOpen]=useState(false)
 return open?<BarcodeScanner onClose={()=>setOpen(false)} onScan={async result=>{await onScan(result);setOpen(false)}}/>:<button type="button" onClick={()=>setOpen(true)}>{children}</button>
}
