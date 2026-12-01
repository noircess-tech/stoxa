import { Link } from 'react-router-dom'
import WorkspaceIcon from '../../workspace/components/WorkspaceIcon.jsx'

export default function PricingJumpLink({ to, back = false, children }) {
  return (
    <Link to={to} preventScrollReset
      className="inline-flex min-h-11 items-center gap-2 rounded-control border border-accent/45 bg-panel/55 px-3.5 text-sm font-semibold text-heading motion-safe:transition-colors hover:border-accent hover:bg-panel">
      {back && <WorkspaceIcon name="arrow" className="size-4 shrink-0 rotate-180" />}
      {children}
      {!back && <WorkspaceIcon name="arrow" className="size-4 shrink-0 rotate-90" />}
    </Link>
  )
}
