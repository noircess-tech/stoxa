import CardCheckoutLauncher from '../components/CardCheckoutLauncher.jsx'
import { paymentMethods } from '../services/paymentApi.js'

const instructions = {
  [paymentMethods.mpesa]: 'Check your phone and approve the M-PESA prompt.',
  [paymentMethods.till]: 'Ask the nominated Till operator to approve the prompt on their phone.',
  [paymentMethods.card]: 'Complete payment on Paystack, then return here for confirmation.',
}

export default function PaymentPendingPage({ payment, preview }) {
  const simulate = import.meta.env.DEV && preview
  return (
    <>
      <p className="mt-4 text-sm leading-relaxed">
        {simulate ? 'Choose a sample outcome to see confirmation or retry.' :
          (payment.method === paymentMethods.card && !payment.checkoutUrl ? 'We’re waiting for Paystack to confirm your card payment.' : instructions[payment.method])}
      </p>
      {!simulate && payment.method === paymentMethods.card && payment.checkoutUrl && (
        <div className="mt-4"><CardCheckoutLauncher url={payment.checkoutUrl} /></div>
      )}
    </>
  )
}
