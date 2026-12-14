import { Link } from 'react-router-dom'
import Button from '../../../../components/ui/Button.jsx'
import { formatDateTime, sessionLabel } from '../../utils/sessionFormatters.js'

export default function SessionCard({ session, onRevoke, busy = false }) {
  return (
    <article className="workspace-frame flex flex-col gap-4 rounded-panel p-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-heading">{sessionLabel(session)}</h3>
          {session.current && <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-body">This device</span>}
        </div>
        <dl className="mt-2 grid gap-1 text-sm text-body">
          <div><dt className="inline">Last active: </dt><dd className="inline">{formatDateTime(session.lastSeenAt || session.createdAt)}</dd></div>
          <div><dt className="inline">Expires: </dt><dd className="inline">{formatDateTime(session.expiresAt)}</dd></div>
        </dl>
        <Link to={encodeURIComponent(session.id)} state={{ session }} className="mt-3 inline-flex text-sm font-medium text-heading">View details</Link>
      </div>
      {!session.current && <Button variant="outline" disabled={busy} onClick={() => onRevoke(session)}>{busy ? 'Ending...' : 'End session'}</Button>}
    </article>
  )
}
