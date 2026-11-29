import CardCheckoutLauncher from '../components/CardCheckoutLauncher.jsx'
import PaymentErrorMessage from '../components/PaymentErrorMessage.jsx'
import PesaLinkTransferDetails from '../components/PesaLinkTransferDetails.jsx'
import { paymentMethods } from '../services/paymentApi.js'

const instructions = {
  [paymentMethods.mpesa]: 'Check your phone and approve the M-PESA prompt.',
  [paymentMethods.till]: 'Ask the nominated Till operator to approve the prompt on their phone.',
  [paymentMethods.pesalink]: 'We’re waiting for the transfer details. Check again before sending money.',
}

export default function PaymentPendingPage({ payment, preview, onPaymentUpdate, onDeclined }) {
  const simulate = import.meta.env.DEV && preview
  const bankTransfer = payment.method === paymentMethods.pesalink && payment.bankTransfer
  const cardCheckout = !simulate && payment.method === paymentMethods.card
  return (
    <>
      {bankTransfer && <PesaLinkTransferDetails details={bankTransfer} amountMinor={payment.amountMinor} />}
      {cardCheckout && (payment.accessCode ? (
        <CardCheckoutLauncher accessCode={payment.accessCode} onPaymentUpdate={onPaymentUpdate} onDeclined={onDeclined} />
      ) : <PaymentErrorMessage className="mt-4">The card popup isn’t ready for this payment. Check again for an update.</PaymentErrorMessage>)}
      {(simulate || (!bankTransfer && !cardCheckout)) && (
        <p className="mt-4 text-sm leading-relaxed">
          {simulate ? 'Choose a sample outcome to see confirmation or retry.' : instructions[payment.method]}
        </p>
      )}
    </>
  )
}
