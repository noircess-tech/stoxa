import { isAdminRole } from '../../../../constants/roles.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { useWorkspaceText } from '../../i18n/useWorkspaceText.js'
import AccountAvatar from './AccountAvatar.jsx'
import AdminRoleBadge from './AdminRoleBadge.jsx'
import BrandIdentity from './BrandIdentity.jsx'
import CommandTrigger from './CommandTrigger.jsx'
import NotificationTrigger from './NotificationTrigger.jsx'

export default function WorkspaceHeader() {
  const t = useWorkspaceText()
  const { demo, workspace, adminPreview } = useWorkspace()
  const roleCandidate = !demo && workspace?.accessMode === 'ADMIN_PREVIEW'
    ? (adminPreview?.role ?? workspace?.administrator?.role)
    : null
  const adminRole = isAdminRole(roleCandidate) ? roleCandidate : null

  return (
    <header className="sticky top-0 z-30 border-b border-(--workspace-divider) bg-canvas">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-control focus:bg-canvas focus:px-3 focus:py-2">
        {t('skipContent')}
      </a>
      <div className="mx-auto grid min-h-16 max-w-[1440px] grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 px-3
        sm:min-h-18 sm:gap-4 sm:px-8 md:grid-cols-[minmax(0,1fr)_minmax(16rem,32rem)_minmax(0,1fr)] lg:px-12 xl:px-16">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <BrandIdentity />
          <AdminRoleBadge role={adminRole} />
        </div>
        <CommandTrigger />
        <div className="flex shrink-0 items-center justify-self-end gap-0.5 sm:gap-1.5">
          <NotificationTrigger />
          <AccountAvatar />
        </div>
      </div>
    </header>
  )
}
