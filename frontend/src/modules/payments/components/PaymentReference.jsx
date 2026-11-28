export default function PaymentReference({ paymentId, reference }) {
  const value = typeof reference === 'string' && reference.trim() ? reference : paymentId
  return (
    <div>
      <dt className="text-sm">Payment reference</dt>
      <dd className="wrap-anywhere font-mono text-sm text-heading">{value}</dd>
    </div>
  )
}
