import { UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { adminPaths } from '../../../constants/routePaths.js'
import { isAdminRole } from '../../../constants/roles.js'
import { useAdminAuth } from '../../admin-authentication/context/AdminAuthContext.jsx'
import AdminRoleBadge from '../../workspace/components/header/AdminRoleBadge.jsx'
import { useWorkspaceText } from '../../workspace/i18n/useWorkspaceText.js'

export default function AdminHeader() {
  const t = useWorkspaceText()
  const { state } = useAdminAuth()
  const adminRole = state.status === 'authenticated' && state.adminId && isAdminRole(state.role)
    ? state.role : null

  return (
    <header className="sticky top-0 z-30 border-b border-(--workspace-divider) bg-canvas">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-40 focus:rounded-control focus:bg-canvas focus:px-3 focus:py-2">
        {t('skipContent')}
      </a>
      <div className="mx-auto flex min-h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:min-h-18 sm:px-8 lg:px-12 xl:px-16">
        <Link to={adminPaths.home} aria-label="STOXA home"
          className="flex min-h-11 min-w-0 items-center rounded-control focus-visible:outline-2 focus-visible:outline-accent">
          <img src={import.meta.env.BASE_URL + 'logo.svg'} width="112" height="34" alt="STOXA"
            className="workspace-wordmark h-8 w-24 shrink-0 object-contain sm:w-28" />
        </Link>
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <AdminRoleBadge role={adminRole} />
          <Link to={adminPaths.account} aria-label={t('openAdminAccount')} title={t('account')}
            className="workspace-tile grid size-11 shrink-0 place-items-center rounded-full text-heading focus-visible:outline-2 focus-visible:outline-accent">
            <UserRound size={20} strokeWidth={1.6} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  )
}
