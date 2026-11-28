import CompletedStep from './CompletedStep.jsx'
import PendingStep from './PendingStep.jsx'

const steps = [
  { label: 'Payment confirmation', detail: 'Payment received and verified.' },
  { label: 'Subscription activation', detail: 'Apply your plan and its module access.' },
  { label: 'Workspace preparation', detail: 'Set up access for the Organisation Owner.' },
]

export default function OnboardingTimeline({ completed, updating }) {
  return (
    <ol aria-label="Activation progress" className="mt-5 divide-y divide-accent/20">
      {steps.map((step, index) => index < completed
        ? <CompletedStep key={step.label} {...step} />
        : <PendingStep key={step.label} {...step} current={index === completed && updating} />)}
    </ol>
  )
}
