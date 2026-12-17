import { Shield, ShieldCheck, Smartphone } from 'lucide-react'
import AccessHeader from '../../../components/layout/AccessHeader.jsx'

export default function MFAOverviewPage({ basePath = '' }) {
  return (
    <div className="space-y-6">
      <AccessHeader
        title="Multi-factor authentication"
        description="Add a second verification step to protect your account."
      />

      <section className="access-section space-y-4">
        <div className="access-section-header">
          <div>
            <h2 className="access-section-title">MFA status</h2>
            <p className="access-section-description">Multi-factor authentication adds an extra layer of security to your sign-in.</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="access-stat-card">
            <div className="access-stat-icon">
              <Shield size={20} />
            </div>
            <div>
              <p className="access-stat-label">MFA enrolment</p>
              <p className="access-stat-value">Not enrolled</p>
              <p className="access-stat-description">Authenticator app not configured</p>
            </div>
          </div>

          <div className="access-stat-card">
            <div className="access-stat-icon">
              <ShieldCheck size={20} />
            </div>
            <div>
              <p className="access-stat-label">Recovery codes</p>
              <p className="access-stat-value">0</p>
              <p className="access-stat-description">Single-use backup codes</p>
            </div>
          </div>

          <div className="access-stat-card">
            <div className="access-stat-icon">
              <Smartphone size={20} />
            </div>
            <div>
              <p className="access-stat-label">Method</p>
              <p className="access-stat-value">—</p>
              <p className="access-stat-description">Authenticator app (TOTP)</p>
            </div>
          </div>
        </div>

        <div className="access-section-body">
          <div className="access-empty-state">
            <Shield size={48} className="access-empty-icon" aria-hidden="true" />
            <h3 className="access-empty-title">MFA not yet configured</h3>
            <p className="access-empty-description">Enrol in multi-factor authentication to add a second verification step to your sign-in process.</p>
          </div>
        </div>
      </section>
    </div>
  )
}
