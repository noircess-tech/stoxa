import SessionCard from './SessionCard.jsx'

export default function SessionList({ sessions, onEnd }) {
  return (
    <ul aria-label="Active sessions" className="grid gap-3">
      {sessions.map(session => <SessionCard key={session.id} session={session} onEnd={onEnd} />)}
    </ul>
  )
}
