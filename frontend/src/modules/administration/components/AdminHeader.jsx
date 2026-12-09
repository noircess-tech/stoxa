import { UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { adminPaths } from '../../../constants/routePaths.js'
import { isAdminRole } from '../../../constants/roles.js'
import { useAdminAuth } from '../../admin-authentication/context/AdminAuthContext.jsx'
import { useDesktopWorkspace } from '../../workspace/layouts/useDesktopWorkspace.js'
import AdaptiveGlobalHeader from '../../workspace/components/header/AdaptiveGlobalHeader.jsx'
import DesktopAdminBadge from '../../workspace/components/header/DesktopAdminBadge.jsx'
import DesktopAvatar from '../../workspace/components/desktop/DesktopAvatar.jsx'
import { accountName } from '../../workspace/utils/greeting.js'
import { adminPhotoSource } from '../account/adminPhotoSource.js'
import AdminRoleBadge from '../../workspace/components/header/AdminRoleBadge.jsx'
import { useWorkspaceText } from '../../workspace/i18n/useWorkspaceText.js'

export default function AdminHeader() {
  const t = useWorkspaceText()
  const desktop = useDesktopWorkspace()
  const { state } = useAdminAuth()
  const adminRole = state.status === 'authenticated' && state.adminId && isAdminRole(state.role)
    ? state.role : null

  return (
    <AdaptiveGlobalHeader className="mx-auto flex min-h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:min-h-18 sm:px-8 lg:px-12 xl:px-16">
        {desktop ? <div className="desktop-header-context"><DesktopAdminBadge role={adminRole} /></div> : <Link to={adminPaths.home} aria-label="STOXA home"
          className="flex min-h-11 min-w-0 items-center rounded-control focus-visible:outline-2 focus-visible:outline-accent">
          <img src={import.meta.env.BASE_URL + 'logo.svg'} width="112" height="34" alt="STOXA"
            className="workspace-wordmark h-8 w-24 shrink-0 object-contain sm:w-28" />
        </Link>}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          {!desktop && <AdminRoleBadge role={adminRole} />}
          <Link to={adminPaths.account} aria-label={t('openAdminAccount')} title={t('account')}
            className="workspace-tile grid size-11 shrink-0 place-items-center rounded-full text-heading focus-visible:outline-2 focus-visible:outline-accent">
            {desktop ? <DesktopAvatar name={accountName(state.account)} src={adminPhotoSource(state.account)} />
              : <UserRound size={20} strokeWidth={1.6} aria-hidden="true" />}
          </Link>
        </div>
    </AdaptiveGlobalHeader>
  )
}
