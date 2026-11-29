import { useEffect, useRef, useState } from 'react'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import PaymentErrorMessage from './PaymentErrorMessage.jsx'

let popup

export default function CardCheckoutLauncher({ accessCode, onPaymentUpdate, verification = false, disabled = false }) {
  const [opening, setOpening] = useState(false)
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false)
  const [error, setError] = useState('')
  const launch = useRef(null)

  useEffect(() => () => {
    const attempt = launch.current
    launch.current = null
    if (attempt?.transaction) popup.cancelTransaction(attempt.transaction.id)
  }, [])

  async function openCheckout() {
    if (disabled || launch.current || awaitingConfirmation || !accessCode) return
    const attempt = {}
    launch.current = attempt
    setOpening(true)
    setError('')

    function finish(failed = false) {
      if (launch.current !== attempt) return
      launch.current = null
      setOpening(false)
      if (failed) {
        if (attempt.transaction) popup.cancelTransaction(attempt.transaction.id)
        setError('The card popup ended without confirmation. Check the payment status.')
      }
      // Success, cancellation and popup errors all require a provider status check.
      onPaymentUpdate()
    }

    try {
      const { default: Paystack } = await import('@paystack/inline-js')
      if (launch.current !== attempt) return
      popup ??= new Paystack()
      attempt.transaction = popup.resumeTransaction(accessCode, {
        onCancel: () => finish(),
        onSuccess: () => {
          if (launch.current !== attempt) return
          setAwaitingConfirmation(true)
          finish()
        },
        onError: () => finish(true),
      })
    } catch {
      finish(true)
    }
  }

  return (
    <Card surface="raised" className="mt-4 grid justify-items-start gap-4">
      <span className="public-logo-plate">
        <img src={import.meta.env.BASE_URL + 'logo.svg'} alt="STOXA" width={150} height={43} className="h-auto w-24" />
      </span>
      <div>
        <h2 className="text-lg font-bold text-heading">{verification ? 'Secure card verification' : 'Secure card payment'}</h2>
        <p className="mt-1 text-sm leading-relaxed">{verification ? 'Use the secure Paystack popup to verify your card. STOXA will check the result with Paystack.' :
          'Enter your card details in the secure popup. Your payment status will update here once it’s verified.'}</p>
      </div>
      {awaitingConfirmation ? <p className="text-sm" role="status">Waiting for Paystack confirmation…</p> : accessCode && (
        <Button disabled={disabled || opening} onClick={openCheckout}>
          {opening ? 'Paystack checkout open…' : verification ? 'Open Paystack verification' : 'Pay by card'}
        </Button>
      )}
      <PaymentErrorMessage>{error}</PaymentErrorMessage>
    </Card>
  )
}
