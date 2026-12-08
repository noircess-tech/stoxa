import { ChevronRight, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/PageHeader.jsx'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'

export default function SettingsPage() {
  const path = useWorkspaceNavigation()
  return (
    <div className="space-y-7">
      <PageHeader icon="settings" title="Settings" description="Manage your personal workspace experience." />
      <nav aria-label="Personal settings" className="workspace-frame max-w-2xl rounded-panel px-5 sm:px-7">
        <Link to={path('preferences')} className="flex min-h-16 items-center gap-4 py-3 text-heading hover:text-accent focus-visible:outline-2 focus-visible:outline-accent">
          <SlidersHorizontal className="size-5" strokeWidth={1.6} aria-hidden="true" />
          <span className="flex-1 text-sm font-medium">Preferences</span>
          <ChevronRight className="size-4 text-body" aria-hidden="true" />
        </Link>
      </nav>
    </div>
  )
}
