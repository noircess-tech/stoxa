import { Clock, KeyRound, Shield, Smartphone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../../../components/ui/Button.jsx'
import { getMfaPolicy } from '../../../security/services/mfaPolicyService.js'
import { getMfaStatus } from '../../../security/services/mfaService.js'
import { useSessions } from '../../../security/hooks/useSessions.js'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessOverviewCard from '../../components/shared/AccessOverviewCard.jsx'
import AccessSectionCard from '../../components/shared/AccessSectionCard.jsx'

export default function SecurityOverview({ basePath = '' }) {
  const { sessions, loading: sessionsLoading } = useSessions()
  const [mfaStatus, setMfaStatus] = useState(null)
  const [policy, setPolicy] = useState(null)

  useEffect(() => {
    let cancelled = false
    getMfaStatus()
      .then(data => { if (!cancelled) setMfaStatus(data) })
      .catch(() => { if (!cancelled) setMfaStatus({ enrolled: false, available: false }) })
    getMfaPolicy()
      .then(data => { if (!cancelled) setPolicy(data) })
      .catch(() => { if (!cancelled) setPolicy({ available: false }) })
    return () => { cancelled = true }
  }, [])

  const activeCount = sessions.filter(s => s.current || !s.revokedAt).length
  const policyLabel = policy?.available && policy?.requirement
    ? policy.requirement === 'required'
      ? 'Required'
      : policy.requirement === 'admins_only'
        ? 'Admins only'
        : 'Optional'
    : 'Not enforced'

  const mfaLabel = mfaStatus?.enrolled ? 'Enrolled' : 'Not enrolled'
  const timeoutLabel = policy?.available && policy?.sessionTimeoutMinutes
    ? `${policy.sessionTimeoutMinutes} min`
    : '—'

  const metrics = [
    { label: 'Active sessions', value: sessionsLoading ? '—' : activeCount },
    { label: 'MFA status', value: mfaStatus ? mfaLabel : '—' },
    { label: 'MFA policy', value: policy ? policyLabel : '—' },
    { label: 'Session expiry', value: policy ? timeoutLabel : '—' },
  ]

  const securityPath = segment => (basePath ? `${basePath}/security/${segment}` : segment)

  const links = [
    { to: securityPath('sessions'), label: 'Sessions', description: 'Review signed-in devices and end untrusted sessions.', Icon: Smartphone },
    { to: securityPath('mfa'), label: 'Multi-factor authentication', description: 'Check enrolment status or register an authenticator app.', Icon: Shield },
    { to: securityPath('mfa/policy'), label: 'MFA & session policy', description: 'Configure authentication requirements and timeouts.', Icon: Clock },
    { to: securityPath('mfa/recovery'), label: 'Recovery codes', description: 'View or regenerate backup account recovery codes.', Icon: KeyRound },
  ]

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '..' },
          { label: 'Security' },
        ]}
        title="Security"
        description="Manage sessions, multi-factor authentication, and sign-in protection for your organisation."
        action={
          <Button variant="outline" to={securityPath('sessions')}>
            Manage sessions
          </Button>
        }
      />

      <AccessOverviewCard
        title="Security status"
        metrics={metrics}
        loading={sessionsLoading}
        loadingLabel="Loading security overview…"
      />

      <AccessSectionCard
        title="Security controls"
        description="Inspect active device sessions, MFA enrolment, and organisation authentication policies."
      >
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {links.map(({ to, label, description, Icon }) => (
            <li key={to} className="min-w-0">
              <Link
                to={to}
                className="workspace-app-card flex h-full flex-col gap-3 rounded-card p-4 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="workspace-tile grid size-10 place-items-center rounded-[.75rem] text-heading">
                  <Icon size={18} strokeWidth={1.65} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-heading">{label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-body">{description}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </AccessSectionCard>
    </div>
  )
}
