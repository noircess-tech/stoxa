import Card from '../../../components/ui/Card.jsx'
import WorkspaceIcon from '../../workspace/components/WorkspaceIcon.jsx'

export function CheckoutHeading({ trial = false }) {
  return <>
    <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-heading">
      <WorkspaceIcon name="lock" className="size-4" />Secure checkout
    </p>
    <h1 tabIndex={-1}>{trial ? 'Activate your free trial' : 'Complete your subscription'}</h1>
    <p className="page-intro">{trial
      ? 'Verify your card to activate your organisation and start your STOXA trial.'
      : 'Choose your preferred payment method to complete your STOXA subscription.'}</p>
  </>
}

export function BillingIdentity({ organisation, email }) {
  if (!organisation?.name && !email) return null
  return <Card as="section" surface="inset" className="sm:p-4" aria-label="Billing details">
    <dl className="grid gap-2 text-sm sm:grid-cols-2">
      {organisation?.name && <div className="min-w-0">
        <dt>Organisation</dt><dd className="mt-1 wrap-anywhere font-semibold text-heading">{organisation.name}</dd>
      </div>}
      {email && <div className="min-w-0">
        <dt>Billing email</dt><dd className="mt-1 wrap-anywhere font-semibold text-heading">{email}</dd>
      </div>}
    </dl>
  </Card>
}

export function PaystackSecurity() {
  return <div className="text-center text-xs leading-relaxed">
    <a href="https://paystack.com/safe/" target="_blank" rel="noopener noreferrer"
      className="inline-flex min-h-8 items-center gap-1.5 font-semibold text-heading underline decoration-accent/55 underline-offset-4 hover:decoration-heading">
      <WorkspaceIcon name="lock" className="size-4 shrink-0" />Payments securely processed by Paystack
    </a>
    <p>Your payment information is processed securely through our payment partner.</p>
  </div>
}
