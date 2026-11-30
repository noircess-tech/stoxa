import Button from '../../../../components/ui/Button.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import { isOnboardingPreview } from '../../../onboarding-preview/previewConfig.js'
import PageHeader from '../../components/PageHeader.jsx'
import { accountSessions } from '../../config/navigation.config.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'
import { accountName } from '../../utils/greeting.js'

export default function AccountPage() {
  const { state: { account } } = useAuth()
  const path = useWorkspaceNavigation()
  const details = [['Name', accountName(account)], ['Verified sign-in email', account?.email], ['Phone', account?.phoneNumber]]
    .filter(([, value]) => value)

  return (
    <div className="space-y-7">
      <PageHeader icon="account" title="Account" description="View your STOXA account details and signed-in devices." />
      <section className="workspace-frame max-w-2xl space-y-4 rounded-panel p-5 sm:p-7">
        <h2 className="text-xl font-semibold text-heading">Profile</h2>
        <dl className="space-y-3">
          {details.map(([label, value]) => <div key={label} className="grid gap-1 sm:grid-cols-[11rem_1fr]">
            <dt className="text-sm">{label}</dt>
            <dd className="text-sm wrap-anywhere font-semibold text-heading">{value}</dd>
          </div>)}
        </dl>
        {!isOnboardingPreview && (
          <Button variant="secondary" className="workspace-button workspace-button-secondary" to={path(accountSessions)}>Manage active sessions</Button>
        )}
      </section>
    </div>
  )
}
