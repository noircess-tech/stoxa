import CardCheckoutLauncher from '../components/CardCheckoutLauncher.jsx'
import PaymentErrorMessage from '../components/PaymentErrorMessage.jsx'
import PesaLinkTransferDetails from '../components/PesaLinkTransferDetails.jsx'
import { paymentMethods } from '../services/paymentApi.js'

const instructions = {
  [paymentMethods.mpesa]: 'Check your phone and approve the M-PESA prompt.',
  [paymentMethods.till]: 'Ask the nominated Till operator to approve the prompt on their phone.',
  [paymentMethods.pesalink]: 'We’re waiting for the transfer details. Check again before sending money.',
  [paymentMethods.card]: 'STOXA is waiting for Paystack to confirm the card verification. Check again shortly.',
}

export default function PaymentPendingPage({ payment, preview, onPaymentUpdate, statusChecking }) {
  const simulate = import.meta.env.DEV && preview
  const bankTransfer = payment.method === paymentMethods.pesalink && payment.bankTransfer
  const hostedCheckout = !simulate && payment.checkoutUrl && !bankTransfer && !payment.accessCode
  const cardCheckout = !simulate && !hostedCheckout && payment.method === paymentMethods.card &&
    (!payment.trial || payment.trial.verificationStatus === 'AWAITING_CHECKOUT')
  return (
    <>
      {bankTransfer && <PesaLinkTransferDetails details={bankTransfer} amountMinor={payment.amountMinor} />}
      {hostedCheckout && <a href={payment.checkoutUrl} className="public-action public-action-secondary mt-4">
        Continue to Paystack
      </a>}
      {cardCheckout && (payment.accessCode ? (
        <CardCheckoutLauncher accessCode={payment.accessCode} onPaymentUpdate={onPaymentUpdate}
          verification={Boolean(payment.trial)} disabled={statusChecking} />
      ) : <PaymentErrorMessage className="mt-4">{payment.trial ? 'Card verification is unavailable. Check again for an update.' :
        'The card popup isn’t ready for this payment. Check again for an update.'}</PaymentErrorMessage>)}
      {(simulate || (!bankTransfer && !cardCheckout && !hostedCheckout)) && (
        <p className="mt-4 text-sm leading-relaxed">
          {simulate ? 'Choose a sample outcome to see confirmation or retry.' : instructions[payment.method]}
        </p>
      )}
    </>
  )
}
