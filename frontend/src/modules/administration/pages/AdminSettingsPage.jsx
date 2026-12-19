import { ChevronRight, LayoutGrid, SlidersHorizontal, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { adminPaths } from '../../../constants/routePaths.js'

export default function AdminSettingsPage() {
  return <div className="mx-auto max-w-3xl space-y-7">
    <header>
      <h1 className="text-4xl font-semibold tracking-tight text-heading">Settings</h1>
      <p className="mt-2 text-sm text-body">Manage your personal account and workspace experience.</p>
    </header>
    <nav aria-label="Personal settings" className="workspace-frame overflow-hidden rounded-panel px-5 sm:px-7">
      <Link to={adminPaths.preferences} className="flex min-h-16 items-center gap-4 border-b border-(--workspace-divider) py-3 text-heading hover:text-accent focus-visible:outline-2 focus-visible:outline-accent">
        <SlidersHorizontal className="size-5" strokeWidth={1.6} aria-hidden="true" />
        <span className="flex-1 text-sm font-medium">Preferences</span>
        <ChevronRight className="size-4 text-body" aria-hidden="true" />
      </Link>
      <Link to={adminPaths.preferences + '#application-layouts'} className="flex min-h-16 items-center gap-4 border-b border-(--workspace-divider) py-3 text-heading hover:text-accent focus-visible:outline-2 focus-visible:outline-accent">
        <LayoutGrid className="size-5" strokeWidth={1.6} aria-hidden="true" />
        <span className="flex-1 text-sm font-medium">Application menu layouts</span>
        <ChevronRight className="size-4 text-body" aria-hidden="true" />
      </Link>
      <Link to={adminPaths.account} className="flex min-h-16 items-center gap-4 py-3 text-heading hover:text-accent focus-visible:outline-2 focus-visible:outline-accent">
        <UserRound className="size-5" strokeWidth={1.6} aria-hidden="true" />
        <span className="flex-1 text-sm font-medium">Account</span>
        <ChevronRight className="size-4 text-body" aria-hidden="true" />
      </Link>
    </nav>
  </div>
}
