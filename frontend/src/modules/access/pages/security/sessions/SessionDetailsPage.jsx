import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Smartphone, LogOut, ShieldAlert, Clock } from 'lucide-react'
import AccessHeader from '../../../components/layout/AccessHeader.jsx'
import Button from '../../../../../components/ui/Button.jsx'

export default function SessionDetailsPage({ basePath = '' }) {
  const [busy, setBusy] = useState(false)

  const session = {
    id: 'sess_001',
    deviceName: 'Chrome on Windows',
    browser: 'Chrome 120',
    os: 'Windows 11',
    ipAddress: '192.168.1.45',
    location: 'Nairobi, Kenya',
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    lastSeenAt: new Date(Date.now() - 3600000).toISOString(),
    expiresAt: new Date(Date.now() + 86400000 * 2).toISOString(),
    current: true,
  }

  async function onRevoke() {
    setBusy(true)
    // Simulate API call
    await new Promise(r => setTimeout(r, 800))
    setBusy(false)
  }

  return (
    <div className="space-y-6">
      <AccessHeader
        title="Session details"
        description="Review information about this signed-in session."
        action={
          <Link to={`${basePath}/security/sessions`} className="access-action-btn access-action-btn">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
            <span>Back to sessions</span>
          </Link>
        }
      />

      <section className="access-section space-y-4">
        <div className="access-section-header">
          <div>
            <h2 className="access-section-title">{session.deviceName}</h2>
            <p className="access-section-description">{session.browser} on {session.os}</p>
          </div>
          <div className="flex items-end gap-2">
            {session.current && (
              <span className="access-badge access-badge-active">
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /></svg>
                This device
              </span>
            )}
          </div>
        </div>

        <div className="access-section-body">
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <dt className="text-xs font-medium text-[var(--color-access-muted)] uppercase tracking-[0.1em]">Created</dt>
              <dd className="text-sm text-[var(--color-access-heading)]">{new Date(session.createdAt).toLocaleString()}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs font-medium text-[var(--color-access-muted)] uppercase tracking-[0.1em]">Last active</dt>
              <dd className="text-sm text-[var(--color-access-heading)]">{new Date(session.lastSeenAt).toLocaleString()}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs font-medium text-[var(--color-access-muted)] uppercase tracking-[0.1em]">Expires</dt>
              <dd className="text-sm text-[var(--color-access-heading)]">{new Date(session.expiresAt).toLocaleString()}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs font-medium text-[var(--color-access-muted)] uppercase tracking-[0.1em]">IP address</dt>
              <dd className="text-sm text-[var(--color-access-heading)]">{session.ipAddress}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs font-medium text-[var(--color-access-muted)] uppercase tracking-[0.1em]">Location</dt>
              <dd className="text-sm text-[var(--color-access-heading)]">{session.location}</dd>
            </div>
          </dl>

          <div className="mt-4 pt-4 border-t border-[var(--color-access-border)]">
            <div className="flex flex-col gap-1">
              <dt className="text-xs font-medium text-[var(--color-access-muted)] uppercase tracking-[0.1em]">Device information</dt>
              <dd className="text-sm text-[var(--color-access-body)]">
                <div className="flex items-center gap-2">
                  <Smartphone size={18} aria-hidden="true" />
                  <span>{session.deviceName}</span>
                </div>
              </dd>
            </div>
          </div>
        </div>

        {!session.current && (
          <div className="access-section-body">
            <button
              onClick={onRevoke}
              disabled={busy}
              className="access-action-btn is-danger w-full"
            >
              {busy ? 'Ending session...' : 'End this session'}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
