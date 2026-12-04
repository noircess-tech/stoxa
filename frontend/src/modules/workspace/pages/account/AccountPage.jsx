import Button from '../../../../components/ui/Button.jsx'
import { contactFaqPath, publicPaths } from '../../../../constants/routePaths.js'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccountDetailsPanel from '../../../authentication/components/AccountDetailsPanel.jsx'
import { isOnboardingPreview } from '../../../onboarding-preview/previewConfig.js'
import SignOutButton from '../../../sessions/components/SignOutButton.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import { accountSessions } from '../../config/navigation.config.js'
import PersonalisationPanel from '../../features/personalisation/PersonalisationPanel.jsx'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { useWorkspaceMembership } from '../../hooks/useWorkspaceMembership.js'
import { accountName } from '../../utils/greeting.js'

export default function AccountPage() {
  const { account, demo, workspace } = useWorkspace()
  const { state: auth } = useAuth()
  const path = useWorkspaceNavigation()
  const membership = useWorkspaceMembership()
  const details = [['Name', accountName(account)], ['Username', account?.username], ['Email', account?.email], ['Phone', account?.phoneNumber]]
    .filter(([, value]) => value)
  const assignment = [['Membership ID', !demo && auth.signInSession?.organisationId === workspace.organisation.id
    ? auth.signInSession.membershipPublicId : null],
    ['Organisation', membership.organisation], ['Role', membership.role],
    ['Department', membership.department], ['Branch', membership.branch]].filter(([, value]) => typeof value === 'string' && value.trim())

  return (
    <div className="space-y-7">
      <PageHeader title="Account" description={demo ? 'Review the sample profile and personalise this workspace.' :
        'Manage your workspace preferences and review your profile and security.'} />
      <section className="workspace-frame max-w-2xl space-y-4 rounded-panel p-5 sm:p-7">
        <h2 className="text-xl font-semibold text-heading">Profile</h2>
        {!demo && !isOnboardingPreview && auth.account && auth.emailVerified
          ? <AccountDetailsPanel className="mt-0" />
          : <dl className="space-y-3">
          {details.map(([label, value]) => <div key={label} className="grid gap-1 sm:grid-cols-[11rem_1fr]">
            <dt className="text-sm">{label}</dt>
            <dd className="text-sm wrap-anywhere font-semibold text-heading">{value}</dd>
          </div>)}
        </dl>}
      </section>
      <section className="workspace-frame max-w-2xl space-y-4 rounded-panel p-5 sm:p-7">
        <h2 className="text-xl font-semibold text-heading">Membership</h2>
        <dl className="space-y-3">
          {assignment.map(([label, value]) => <div key={label} className="grid gap-1 sm:grid-cols-[11rem_1fr]">
            <dt className="text-sm">{label}</dt>
            <dd className="text-sm wrap-anywhere font-semibold text-heading">{value}</dd>
          </div>)}
        </dl>
      </section>
      <section id="appearance" className="workspace-frame max-w-2xl space-y-4 rounded-panel p-5 sm:p-7">
        <h2 className="text-xl font-semibold text-heading">Appearance</h2>
        <PersonalisationPanel />
      </section>
      {!demo && !isOnboardingPreview && (
        <section className="workspace-frame max-w-2xl space-y-4 rounded-panel p-5 sm:p-7">
          <h2 className="text-xl font-semibold text-heading">Security</h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" to={path(accountSessions)}>Manage active sessions</Button>
            <SignOutButton />
          </div>
        </section>
      )}
      {!demo && <section className="workspace-frame max-w-2xl space-y-4 rounded-panel p-5 sm:p-7">
        <h2 className="text-xl font-semibold text-heading">Help and support</h2>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" to={publicPaths.contact}>Contact STOXA</Button>
          <Button variant="ghost" to={contactFaqPath}>View FAQs</Button>
        </div>
      </section>}
    </div>
  )
}
