import { useState } from 'react'
import { LogOut, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { adminPaths } from '../../../constants/routePaths.js'
import { adminRoleLabels } from '../../../constants/roles.js'
import { useAdminAuth } from '../../admin-authentication/context/AdminAuthContext.jsx'

export default function AdminHeader() {
  const { state, logout } = useAdminAuth()
  const [signOutError, setSignOutError] = useState('')
  const name = [state.account?.firstName, state.account?.lastName].filter(Boolean).join(' ') || state.account?.username || 'Administrator'

  async function signOut() {
    setSignOutError('')
    const result = await logout()
    if (result?.form) setSignOutError(result.form)
  }

  return (
    <header className="sticky top-0 z-30 border-b border-(--workspace-divider) bg-canvas/90 backdrop-blur-xl">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-40 focus:rounded-control focus:bg-canvas focus:px-3 focus:py-2">
        Skip to admin content
      </a>
      <div className="mx-auto flex min-h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:min-h-18 sm:px-8 lg:px-12 xl:px-16">
        <Link to={adminPaths.home} aria-label="STOXA Admin Portal home"
          className="flex min-h-11 min-w-0 items-center gap-3 rounded-control focus-visible:outline-2 focus-visible:outline-accent">
          <img src={import.meta.env.BASE_URL + 'logo.svg'} width="112" height="34" alt="STOXA"
            className="workspace-wordmark h-8 w-24 shrink-0 object-contain sm:w-28" />
          <span className="hidden border-l border-(--workspace-line) pl-3 text-sm font-semibold text-heading sm:inline">Admin Portal</span>
        </Link>
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <div className="hidden min-w-0 text-right sm:block">
            <p className="truncate text-sm font-semibold text-heading">{name}</p>
            <p className="truncate text-xs text-body">{adminRoleLabels[state.role] || 'Administrator'}</p>
          </div>
          <Link to={adminPaths.account} aria-label="Open admin account" title="Account"
            className="workspace-tile grid size-11 shrink-0 place-items-center rounded-full text-heading focus-visible:outline-2 focus-visible:outline-accent">
            <UserRound size={20} strokeWidth={1.6} aria-hidden="true" />
          </Link>
          <button type="button" onClick={() => void signOut()} aria-label="Sign out" title="Sign out"
            className="workspace-tile grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-heading focus-visible:outline-2 focus-visible:outline-accent">
            <LogOut size={19} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </div>
      {signOutError && <p role="alert" className="mx-auto max-w-[1440px] px-4 pb-3 text-sm text-heading sm:px-8 lg:px-12 xl:px-16">{signOutError}</p>}
    </header>
  )
}
