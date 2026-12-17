import SecurityHeader from '../../components/layout/SecurityHeader.jsx'
export default function MFAOverviewPage() {
  return (
    <div className="space-y-6">
      <SecurityHeader title="Multi-factor authentication" description="Add a second verification step to protect your account." />
      <div className="workspace-frame rounded-panel p-5">
        <h2 className="text-base font-semibold text-heading">Not available yet</h2>
        <p className="mt-2 text-sm text-body">Multi-factor authentication setup is not available in this environment yet. Your password and active session controls are still available.</p>
      </div>
    </div>
  )
}
