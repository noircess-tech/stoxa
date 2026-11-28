import CardCheckoutLauncher from '../components/CardCheckoutLauncher.jsx'
import PesaLinkTransferDetails from '../components/PesaLinkTransferDetails.jsx'
import { paymentMethods } from '../services/paymentApi.js'

const instructions = {
  [paymentMethods.mpesa]: 'Check your phone and approve the M-PESA prompt.',
  [paymentMethods.till]: 'Ask the nominated Till operator to approve the prompt on their phone.',
  [paymentMethods.pesalink]: 'We’re waiting for the transfer details. Check again before sending money.',
  [paymentMethods.card]: 'We’re waiting for Paystack to confirm your card payment.',
}

export default function PaymentPendingPage({ payment, preview, onPaymentUpdate }) {
  const simulate = import.meta.env.DEV && preview
  const bankTransfer = payment.method === paymentMethods.pesalink && payment.bankTransfer
  const cardCheckout = !simulate && payment.method === paymentMethods.card && (payment.accessCode || payment.checkoutUrl)
  return (
    <>
      {bankTransfer && <PesaLinkTransferDetails details={bankTransfer} amountMinor={payment.amountMinor} />}
      {cardCheckout && (
        <CardCheckoutLauncher accessCode={payment.accessCode} checkoutUrl={payment.checkoutUrl} onPaymentUpdate={onPaymentUpdate} />
      )}
      {(simulate || (!bankTransfer && !cardCheckout)) && (
        <p className="mt-4 text-sm leading-relaxed">
          {simulate ? 'Choose a sample outcome to see confirmation or retry.' : instructions[payment.method]}
        </p>
      )}
    </>
  )
}
