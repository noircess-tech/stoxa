import Modal from '../ui/Modal.jsx'
export default function AdaptiveDialog({ open, onClose, title, children, sheet = false, initialFocusRef, className = '' }) {
  return <Modal open={open} onClose={onClose} title={title} initialFocusRef={initialFocusRef}
    presentation={sheet ? 'sheet' : 'adaptive'} className={'workspace-dialog ' + className}>{children}</Modal>
}
