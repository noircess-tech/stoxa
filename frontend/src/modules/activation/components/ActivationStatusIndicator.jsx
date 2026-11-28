import Badge from '../../../components/ui/Badge.jsx'

export default function ActivationStatusIndicator({ title, ready }) {
  return (
    <div aria-live="polite" aria-atomic="true" className="flex flex-wrap items-center justify-between gap-2.5">
      <h2 id="activation-title" className="text-lg font-bold text-heading">{title}</h2>
      {ready && <Badge tone="accent">Ready</Badge>}
    </div>
  )
}
