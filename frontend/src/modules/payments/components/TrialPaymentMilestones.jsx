import Alert from '../../../components/ui/Alert.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'

const verification = {
  AWAITING_CHECKOUT: ['Verify payment method', 'Open the secure Paystack popup to verify your card.'],
  PENDING: ['Payment verification pending', 'STOXA is waiting for confirmation from Paystack.', 'pending'],
  VERIFIED: ['Payment method verified', 'Paystack confirmed the payment method required for the trial.', 'success'],
  FAILED: ['Payment verification unsuccessful', 'Check the status before trying another verification.', 'error'],
  CANCELLED: ['Payment verification cancelled', 'Check whether the verification can be retried.', 'error'],
}

const activation = {
  PENDING: ['Trial activation pending', 'STOXA is preparing your Enterprise trial.', 'pending'],
  ACTIVE: ['Trial activated', 'Your Enterprise trial is active.', 'success'],
  FAILED: ['Trial activation unsuccessful', 'Your verification is saved. Check the activation status again.', 'error'],
}

const organisation = {
  PENDING: ['Organisation activation pending', 'STOXA is preparing access to your organisation workspace.', 'pending'],
  ACTIVE: ['Organisation activated', 'Your organisation workspace is ready.', 'success'],
  FAILED: ['Organisation activation unsuccessful', 'Check the activation status again or contact support.', 'error'],
}

const refund = {
  PENDING: ['Verification refund pending', 'The verification refund is awaiting processing.', 'pending'],
  COMPLETED: ['Verification refund processed', 'Paystack confirmed the refund. Receipt timing depends on the payment provider.', 'success'],
  FAILED: ['Verification refund unsuccessful', 'Contact support about the verification refund.', 'error'],
}

function Milestone({ detail }) {
  const [heading, description, tone] = detail
  return (
    <Alert tone={tone === 'pending' ? 'info' : tone}>
      <h2 className="flex items-center gap-2 font-bold text-heading">
        {tone === 'pending' ? <Spinner label={null} /> :
          <span aria-hidden="true">{tone === 'success' ? '✓' : tone === 'error' ? '×' : '◷'}</span>}
        {heading}
      </h2>
      <p className="mt-1">{description}</p>
    </Alert>
  )
}

export function OrganisationPaymentMilestone({ status }) {
  const detail = organisation[status]
  return detail ? <Milestone detail={detail} /> : null
}

export default function TrialPaymentMilestones({ trial }) {
  const verified = trial.verificationStatus === 'VERIFIED'
  const statuses = [
    verification[trial.verificationStatus],
    verified && activation[trial.activationStatus],
    verified && trial.activationStatus === 'ACTIVE' && organisation[trial.organisationStatus],
    refund[trial.refundStatus],
  ].filter(Boolean)
  return (
    <div className="grid gap-2" aria-label="Trial verification and activation">
      {statuses.map(detail => <Milestone key={detail[0]} detail={detail} />)}
    </div>
  )
}
