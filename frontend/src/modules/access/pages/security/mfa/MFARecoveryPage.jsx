import AccessHeader from '../../../components/layout/AccessHeader.jsx'

export default function MFARecoveryPage({ basePath = '' }) {
  return (
    <div className="space-y-6">
      <AccessHeader
        title="Recovery codes"
        description="Generate and manage single-use recovery codes for account recovery."
      />

      <section className="access-section space-y-4">
        <div className="access-section-header">
          <div>
            <h2 className="access-section-title">Recovery codes</h2>
            <p className="access-section-description">Recovery codes let you regain access to your account if you lose your authenticator device.</p>
          </div>
        </div>

        <div className="access-section-body">
          <div className="access-empty-state">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className="access-empty-icon" aria-hidden="true"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" /></svg>
            <h3 className="access-empty-title">No recovery codes</h3>
            <p className="access-empty-description">Recovery codes are generated when you enrol in multi-factor authentication.</p>
          </div>
        </div>
      </section>
    </div>
  )
}
