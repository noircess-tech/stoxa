import { useEffect, useState } from 'react'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'

const deadlineFormat = new Intl.DateTimeFormat('en-KE', {
  timeZone: 'Africa/Nairobi', dateStyle: 'medium', timeStyle: 'short',
})

export default function PesaLinkTransferDetails({ details, amountMinor }) {
  const [now, setNow] = useState(Date.now)
  const [feedback, setFeedback] = useState('')
  const expires = Date.parse(details.expiresAt)
  const secondsLeft = Math.max(0, Math.ceil((expires - now) / 1000))

  useEffect(() => {
    if (Date.now() >= expires) return
    const timer = window.setInterval(() => {
      const currentTime = Date.now()
      setNow(currentTime)
      if (currentTime >= expires) window.clearInterval(timer)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [expires])

  async function copy(value, label) {
    try {
      await navigator.clipboard.writeText(value)
      setFeedback(`${label} copied.`)
    } catch {
      setFeedback(`Copy the ${label.toLowerCase()} manually.`)
    }
  }

  if (secondsLeft === 0) {
    return (
      <p className="mt-4 text-sm leading-relaxed" role="status">
        The transfer window has ended. If you already sent the payment, check its status here before trying again.
      </p>
    )
  }

  const minutes = Math.floor(secondsLeft / 60)
  const seconds = String(secondsLeft % 60).padStart(2, '0')

  return (
    <Card surface="raised" className="mt-4 space-y-4">
      <div>
        <h2 className="text-lg font-bold text-heading">PesaLink bank transfer</h2>
        <p className="mt-1 text-sm leading-relaxed">
          Choose PesaLink in your banking app. Send exactly <strong>{formatKes(amountMinor)}</strong> to the temporary account below and use the provided narration.
        </p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        {details.bankName && <div><dt className="text-sm">Bank</dt><dd className="wrap-anywhere font-semibold text-heading">{details.bankName}</dd></div>}
        {details.accountName && <div><dt className="text-sm">Account name</dt><dd className="wrap-anywhere font-semibold text-heading">{details.accountName}</dd></div>}
        {[
          ['Account number', details.accountNumber],
          ['Narration', details.narration],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm">{label}</dt>
            <dd className="flex flex-wrap items-center gap-x-3">
              <span className="wrap-anywhere min-w-0 font-mono text-sm text-heading">{value}</span>
              <Button variant="text" aria-label={`Copy ${label.toLowerCase()}`} onClick={() => copy(value, label)}>Copy</Button>
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-sm">
        <strong className="tabular-nums text-heading">{minutes}:{seconds}</strong> remaining · Expires {deadlineFormat.format(expires)} EAT
      </p>
      <p className="text-sm" role="status">{feedback}</p>
    </Card>
  )
}
