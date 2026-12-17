export default function PaymentFailedPage({ expired, cancelled }) {
  return (
    <p className="mt-4 text-sm leading-relaxed">
      {expired ? 'The approval window ended. Retry the payment or choose another method.' :
        cancelled ? 'This payment was cancelled. Review your payment options to continue.' :
          'The payment was unsuccessful. Retry the payment or choose another method.'}
    </p>
  )
}
