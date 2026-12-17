import {useState} from 'react'
import AdaptiveDialog from './AdaptiveDialog.jsx'
export default function AdaptiveFilters({children,title='Filters'}){const [open,setOpen]=useState(false);return <><div className="hidden md:flex md:flex-wrap md:gap-3">{children}</div><div className="md:hidden"><button type="button" className="min-h-11" onClick={()=>setOpen(true)}>{title}</button><AdaptiveDialog open={open} onClose={()=>setOpen(false)} title={title}>{open&&children}<button type="button" className="min-h-11" onClick={()=>setOpen(false)}>Done</button></AdaptiveDialog></div></>}
