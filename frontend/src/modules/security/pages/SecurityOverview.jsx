import { Link } from 'react-router-dom'
import SecurityHeader from '../components/layout/SecurityHeader.jsx'

export default function SecurityOverview({ basePath = '' }) {
  const cards = [
    { title: 'Active sessions', description: 'Review signed-in devices and end sessions you do not recognize.', to: `${basePath}/sessions` },
    { title: 'Multi-factor authentication', description: 'Add an extra verification step when it becomes available for your account.', to: `${basePath}/mfa` },
  ]
  return (
    <div className="space-y-6">
      <SecurityHeader title="Security" description="Manage sign-in protection and active account sessions." />
      <div className="grid gap-4 md:grid-cols-2">
        {cards.map(card => (
          <Link key={card.title} to={card.to} className="workspace-frame rounded-panel p-5 hover:bg-panel/40">
            <h2 className="text-base font-semibold text-heading">{card.title}</h2>
            <p className="mt-2 text-sm text-body">{card.description}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
