export function remainingSeconds(deadline, now) {
  return Math.max(0, Math.ceil((deadline - now) / 1000))
}

export function formatCountdown(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export default function OTPResendTimer({ seconds, pending, isResending, onResend }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-body">
      <span>Didn’t receive the email?</span>
      <button type="button" className="text-action px-1 disabled:no-underline disabled:opacity-65"
        onClick={onResend} disabled={pending || seconds > 0}>
        {isResending ? 'Resending…' : 'Resend code'}
      </button>
      {seconds > 0 && <span role="timer" className="tabular-nums">Available in {formatCountdown(seconds)}</span>}
    </div>
  )
}
