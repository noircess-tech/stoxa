import { Link } from 'react-router-dom'
import ApplicationGrid from '../../../components/applications/ApplicationGrid.jsx'
import WorkspaceEmptyState from '../../../components/WorkspaceEmptyState.jsx'
import { useWorkspaceNavigation } from '../../../hooks/useWorkspaceNavigation.js'

export default function BusinessApplications({ applications }) {
  const workspacePath = useWorkspaceNavigation()
  return (
    <section aria-labelledby="workspace-business-applications" className="space-y-3">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="workspace-business-applications" className="workspace-section-title">Business Applications</h2>
        <Link className="inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-semibold text-accent hover:bg-panel"
          to={workspacePath('apps')}>View all applications</Link>
      </header>
      {applications.length ? <ApplicationGrid applications={applications} /> : (
        <WorkspaceEmptyState title="No business applications available" description="View your subscription to see which modules your plan includes." />
      )}
    </section>
  )
}
