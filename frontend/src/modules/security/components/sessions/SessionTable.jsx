import SessionCard from './SessionCard.jsx'
export default function SessionTable({ sessions, onRevoke, busyId }) {
  return <div className="grid gap-3">{sessions.map(session => <SessionCard key={session.id} session={session} onRevoke={onRevoke} busy={busyId===session.id} />)}</div>
}
