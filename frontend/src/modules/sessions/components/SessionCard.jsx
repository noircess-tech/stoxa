import { useContext } from 'react'
import Badge from '../../../components/ui/Badge.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'

import { defaultPersonalisation } from '../../workspace/config/workspace.config.js'
import { PersonalisationContext } from '../../workspace/features/personalisation/usePersonalisation.js'
import { formatPersonalDate } from '../../workspace/utils/formatPersonalDate.js'

export default function SessionCard({ session, onEnd }) {
  const personalisation = useContext(PersonalisationContext)
  const preferences = personalisation?.preferences ?? defaultPersonalisation
  const name = session.deviceName || (session.current ? 'This device' : 'Other device')
  const times = [['Signed in', session.createdAt], ['Last active', session.lastSeenAt], ['Expires', session.expiresAt]]

  return (
    <Card as="li" surface="inset" className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="wrap-anywhere font-semibold text-heading">{name}</h2>
          {session.current && <Badge tone="accent">Current session</Badge>}
        </div>
        <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
          {times.filter(([, value]) => value != null).map(([label, value]) => (
            <div key={label}>
              <dt className="font-semibold text-heading">{label}</dt>
              <dd><time dateTime={new Date(value).toISOString()}>{formatPersonalDate(value, preferences, { includeTime: true })}</time></dd>
            </div>
          ))}
        </dl>
      </div>
      {!session.current && (
        <Button variant="secondary" className="justify-self-start" aria-label={`End session on ${name}`} onClick={() => onEnd(session)}>
          End session
        </Button>
      )}
    </Card>
  )
}
