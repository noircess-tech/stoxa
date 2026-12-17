import AdaptiveDialog from './AdaptiveDialog.jsx'
export default function AdaptiveRecordDetails({open,onClose,title,children}){return <AdaptiveDialog open={open} onClose={onClose} title={title}>{children}</AdaptiveDialog>}
