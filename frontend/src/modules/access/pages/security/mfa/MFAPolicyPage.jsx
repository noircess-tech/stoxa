import { useEffect, useState } from 'react'
import ErrorMessage from '../../../../../components/feedback/ErrorMessage.jsx'
import SuccessMessage from '../../../../../components/feedback/SuccessMessage.jsx'
import Button from '../../../../../components/ui/Button.jsx'
import { getMfaPolicy, updateMfaPolicy } from '../../../../security/services/mfaPolicyService.js'
import AccessHeader from '../../../components/layout/AccessHeader.jsx'
import AccessSectionCard from '../../../components/shared/AccessSectionCard.jsx'

export default function MFAPolicyPage({ basePath = '' }) {
  const [policy, setPolicy] = useState({
    requirement: 'optional',
    sessionTimeoutMinutes: '480',
    inactivityTimeoutMinutes: '30',
  })
  const [available, setAvailable] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [savedMessage, setSavedMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getMfaPolicy()
      .then(data => {
        if (cancelled) return
        setAvailable(Boolean(data?.available))
        if (data?.requirement || data?.sessionTimeoutMinutes) {
          setPolicy({
            requirement: data.requirement || 'optional',
            sessionTimeoutMinutes: String(data.sessionTimeoutMinutes || 480),
            inactivityTimeoutMinutes: String(data.inactivityTimeoutMinutes || 30),
          })
        }
      })
      .catch(() => {
        if (!cancelled) setAvailable(false)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [])

  async function onSave(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setSavedMessage('')
    try {
      await updateMfaPolicy({
        requirement: policy.requirement,
        sessionTimeoutMinutes: Number(policy.sessionTimeoutMinutes),
        inactivityTimeoutMinutes: Number(policy.inactivityTimeoutMinutes),
      })
      setSavedMessage('MFA and session policy updated.')
    } catch (err) {
      setError(err.message || 'Could not save MFA policy.')
    } finally {
      setBusy(false)
    }
  }

  const securityPath = basePath ? `${basePath}/security` : '../..'

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '../../..' },
          { label: 'Security', to: securityPath },
          { label: 'MFA policy' },
        ]}
        title="MFA policy"
        description="Configure multi-factor authentication requirements and session timeout durations for your organisation."
        action={
          <Button variant="outline" to={securityPath}>
            Security overview
          </Button>
        }
      />

      <AccessSectionCard
        title="Organisation authentication policy"
        description="Set whether multi-factor authentication is optional, admin-only, or mandatory for all users."
      >
        <form onSubmit={onSave} className="max-w-xl space-y-5">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">MFA requirement</span>
            <select
              value={policy.requirement}
              disabled={loading || busy}
              onChange={e => { setPolicy(p => ({ ...p, requirement: e.target.value })); setSavedMessage('') }}
              className="stoxa-input"
            >
              <option value="optional">Optional — users may enrol</option>
              <option value="admins_only">Admins only — required for administrators</option>
              <option value="required">Required — all users must enrol</option>
            </select>
            <span className="mt-1.5 block text-xs text-body">
              Optional lets members choose when to enrol. Required enforces enrolment across the organisation.
            </span>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">Session timeout</span>
            <select
              value={policy.sessionTimeoutMinutes}
              disabled={loading || busy}
              onChange={e => { setPolicy(p => ({ ...p, sessionTimeoutMinutes: e.target.value })); setSavedMessage('') }}
              className="stoxa-input"
            >
              <option value="480">8 hours (480 minutes)</option>
              <option value="240">4 hours (240 minutes)</option>
              <option value="60">1 hour (60 minutes)</option>
            </select>
            <span className="mt-1.5 block text-xs text-body">
              After this period, signed-in sessions must re-authenticate.
            </span>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">Inactivity timeout</span>
            <select
              value={policy.inactivityTimeoutMinutes}
              disabled={loading || busy}
              onChange={e => { setPolicy(p => ({ ...p, inactivityTimeoutMinutes: e.target.value })); setSavedMessage('') }}
              className="stoxa-input"
            >
              <option value="30">30 minutes</option>
              <option value="15">15 minutes</option>
              <option value="60">1 hour</option>
            </select>
            <span className="mt-1.5 block text-xs text-body">
              Idle sessions expire automatically once this limit is reached.
            </span>
          </label>

          {!loading && !available && (
            <p className="text-xs text-body">
              Saving organisation MFA policies requires an active security policy service.
            </p>
          )}

          <ErrorMessage>{error}</ErrorMessage>
          <SuccessMessage>{savedMessage}</SuccessMessage>

          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={loading || busy}>
              {busy ? 'Saving...' : 'Save policy'}
            </Button>
          </div>
        </form>
      </AccessSectionCard>
    </div>
  )
}
