import InstallAppButton from './InstallAppButton.jsx'

import { isAdminRole } from '../../../../constants/roles.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { useDesktopWorkspace } from '../../layouts/useDesktopWorkspace.js'
import AdaptiveGlobalHeader from './AdaptiveGlobalHeader.jsx'
import DesktopAdminBadge from './DesktopAdminBadge.jsx'
import DesktopOrganisationIdentity from './DesktopOrganisationIdentity.jsx'
import AccountAvatar from './AccountAvatar.jsx'
import AdminRoleBadge from './AdminRoleBadge.jsx'
import BrandIdentity from './BrandIdentity.jsx'
import CommandTrigger from './CommandTrigger.jsx'
import NotificationTrigger from './NotificationTrigger.jsx'

export default function WorkspaceHeader() {
  const desktop = useDesktopWorkspace()
  const { demo, workspace, adminPreview } = useWorkspace()

  const roleCandidate =
    !demo && workspace?.accessMode === 'ADMIN_PREVIEW'
      ? (adminPreview?.role ?? workspace?.administrator?.role)
      : null

  const adminRole = isAdminRole(roleCandidate)
    ? roleCandidate
    : null

  return (
    <AdaptiveGlobalHeader
      className="mx-auto grid min-h-16 max-w-[1440px] grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 px-3 sm:min-h-18 sm:gap-4 sm:px-8 md:grid-cols-[minmax(0,1fr)_minmax(16rem,32rem)_minmax(0,1fr)] lg:px-12 xl:px-16"
    >
      {desktop ? (
        <div className="desktop-header-context">
          <DesktopAdminBadge role={adminRole} />
          <DesktopOrganisationIdentity />
        </div>
      ) : (
        <BrandIdentity />
      )}

      <CommandTrigger />

      <div className="flex shrink-0 items-center justify-self-end gap-0.5 sm:gap-1.5">
        {!demo && <InstallAppButton />}
        <NotificationTrigger />

        {!desktop && (
          <AdminRoleBadge role={adminRole} />
        )}

        <AccountAvatar />
      </div>
    </AdaptiveGlobalHeader>
  )
}
