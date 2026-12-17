import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../components/ui/Button.jsx'
import Modal from '../../../components/ui/Modal.jsx'

export default function TerminateSessionDialog({ session, pending, error, onClose, onConfirm }) {
  return (
    <Modal open={Boolean(session)} onClose={onClose} title="End this session?">
      <p className="wrap-anywhere text-sm leading-relaxed">
        {session?.deviceName ? <>STOXA will sign out <strong>{session.deviceName}</strong>.</> : 'STOXA will sign out the selected device.'}
      </p>
      <ErrorMessage className="mt-3">{error}</ErrorMessage>
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <Button variant="secondary" disabled={pending} onClick={onClose}>Cancel</Button>
        <Button disabled={pending} onClick={onConfirm}>{pending ? 'Ending session…' : 'End session'}</Button>
      </div>
    </Modal>
  )
}
