import Badge from '../../../components/ui/Badge.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'

export default function PendingStep({ label, detail, current }) {
  return (
    <li aria-current={current ? 'step' : undefined} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border border-accent/40 text-accent">
        {current ? <Spinner label={null} /> : '–'}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-heading">{label}</p>
        <p className="mt-0.5 text-sm text-body">{detail}</p>
      </div>
      <Badge>{current ? 'In progress' : 'Waiting'}</Badge>
    </li>
  )
}
