import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../components/ui/Button.jsx'
import Modal from '../../../components/ui/Modal.jsx'
import { formatCountdown } from '../../authentication/components/OTPResendTimer.jsx'

export default function SessionExpiryDialog({ open, onClose, session }) {
  return (
    <Modal open={open} onClose={onClose} title="Your session is about to end">
      <p className="text-sm leading-relaxed">Extend your session to keep working.</p>
      <p className="mt-2 text-sm font-semibold text-heading" role="timer">
        Session ends in {formatCountdown(session.secondsLeft ?? 0)}.
      </p>
      <ErrorMessage className="mt-3">{session.error}</ErrorMessage>
      <div className="mt-4 flex justify-end">
        <Button disabled={session.pending || session.unsupported} onClick={session.renew}>
          {session.pending ? 'Extending session…' : 'Stay signed in'}
        </Button>
      </div>
    </Modal>
  )
}
