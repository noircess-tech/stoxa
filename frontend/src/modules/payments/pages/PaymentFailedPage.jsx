export default function PaymentFailedPage({ expired }) {
  return (
    <p className="mt-4 text-sm leading-relaxed">
      {expired ? 'The approval window ended. Retry the payment or choose another method.' :
        'The payment was unsuccessful. Retry the payment or choose another method.'}
    </p>
  )
}
