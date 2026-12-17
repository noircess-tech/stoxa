import { Link } from 'react-router-dom'
import { Shield, ShieldAlert, Clock, Smartphone } from 'lucide-react'
import AccessHeader from '../../components/layout/AccessHeader.jsx'

export default function SecurityOverview({ basePath = '' }) {
  return (
    <div className="space-y-6">
      <AccessHeader
        title="Security"
        description="Manage sessions, multi-factor authentication, and sign-in protection for your organisation."
      />

      <section className="access-section space-y-4">
        <div className="access-section-header">
          <div>
            <h2 className="access-section-title">Security status</h2>
            <p className="access-section-description">Your organisation's authentication and access protection settings.</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="access-stat-card">
            <div className="access-stat-icon">
              <Smartphone size={20} />
            </div>
            <div>
              <p className="access-stat-label">Active sessions</p>
              <p className="access-stat-value">3</p>
              <p className="access-stat-description">Devices currently signed in</p>
            </div>
          </div>

          <div className="access-stat-card">
            <div className="access-stat-icon">
              <Shield size={20} />
            </div>
            <div>
              <p className="access-stat-label">MFA status</p>
              <p className="access-stat-value">Optional</p>
              <p className="access-stat-description">Multi-factor authentication</p>
            </div>
          </div>

          <div className="access-stat-card">
            <div className="access-stat-icon">
              <ShieldAlert size={20} />
            </div>
            <div>
              <p className="access-stat-label">Security events</p>
              <p className="access-stat-value">0</p>
              <p className="access-stat-description">Last 30 days</p>
            </div>
          </div>

          <div className="access-stat-card">
            <div className="access-stat-icon">
              <Clock size={20} />
            </div>
            <div>
              <p className="access-stat-label">Session expiry</p>
              <p className="access-stat-value">480 min</p>
              <p className="access-stat-description">Absolute timeout</p>
            </div>
          </div>
        </div>

        <div className="access-section-body">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Link to={`${basePath}/security/sessions`} className="access-app-tile">
              <div className="access-app-icon">
                <Smartphone size={20} />
              </div>
              <span>Sessions</span>
            </Link>
            <Link to={`${basePath}/security/mfa`} className="access-app-tile">
              <div className="access-app-icon">
                <Shield size={20} />
              </div>
              <span>MFA</span>
            </Link>
            <Link to={`${basePath}/security/mfa/policy`} className="access-app-tile">
              <div className="access-app-icon">
                <ShieldAlert size={20} />
              </div>
              <span>Policy</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
