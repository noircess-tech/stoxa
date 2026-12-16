import AccessHeader from '../../../components/layout/AccessHeader.jsx'

export default function MFAPolicyPage({ basePath = '' }) {
  return (
    <div className="space-y-6">
      <AccessHeader
        title="MFA policy"
        description="Configure multi-factor authentication requirements for your organisation."
      />

      <section className="access-section space-y-4">
        <div className="access-section-header">
          <div>
            <h2 className="access-section-title">Organisation MFA policy</h2>
            <p className="access-section-description">Set whether multi-factor authentication is required for sign-in.</p>
          </div>
        </div>

        <div className="access-section-body space-y-4">
          <div className="access-field">
            <label className="access-field-label">MFA requirement</label>
            <select className="access-field-input">
              <option value="optional">Optional — users may enrol</option>
              <option value="admins_only">Admins only — required for administrators</option>
              <option value="required">Required — all users must enrol</option>
            </select>
            <p className="access-field-hint">Optional allows users to choose whether to enrol. Required enforces enrolment for all users.</p>
          </div>

          <div className="access-field">
            <label className="access-field-label">Session timeout</label>
            <select className="access-field-input">
              <option value="480">8 hours (480 minutes)</option>
              <option value="240">4 hours (240 minutes)</option>
              <option value="60">1 hour (60 minutes)</option>
            </select>
            <p className="access-field-hint">After this period, users must reauthenticate.</p>
          </div>

          <div className="access-field">
            <label className="access-field-label">Inactivity timeout</label>
            <select className="access-field-input">
              <option value="30">30 minutes</option>
              <option value="15">15 minutes</option>
              <option value="60">1 hour</option>
            </select>
            <p className="access-field-hint">Sessions inactive beyond this period will expire.</p>
          </div>
        </div>
      </section>
    </div>
  )
}
