import Badge from '../../../components/ui/Badge.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'

const steps = [
  { label: 'Payment confirmation', detail: 'Payment received and verified.' },
  { label: 'Subscription activation', detail: 'Apply your plan and its module access.' },
  { label: 'Workspace preparation', detail: 'Set up access for the Organisation Owner.' },
]

export default function OnboardingTimeline({ completed, updating }) {
  return (
    <ol aria-label="Activation progress" className="mt-5 divide-y divide-accent/20">
      {steps.map(({ label, detail }, index) => {
        const done = index < completed
        const current = index === completed && updating
        return (
          <li key={label} aria-current={current ? 'step' : undefined}
            className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
            <span aria-hidden="true"
              className={`grid size-8 shrink-0 place-items-center rounded-full border border-accent/40 ${done ? 'bg-accent text-on-accent' : 'text-accent'}`}>
              {done ? '✓' : current ? <Spinner label={null} /> : '–'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-heading">{label}</p>
              <p className="mt-0.5 text-sm text-body">{detail}</p>
            </div>
            <Badge tone={done ? 'accent' : 'neutral'}>{done ? 'Complete' : current ? 'In progress' : 'Waiting'}</Badge>
          </li>
        )
      })}
    </ol>
  )
}
