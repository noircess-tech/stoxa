import { Link } from 'react-router-dom'
import ApplicationGrid from '../../../components/applications/ApplicationGrid.jsx'
import WorkspaceEmptyState from '../../../components/WorkspaceEmptyState.jsx'
import { usePersonalisation } from '../../../features/personalisation/usePersonalisation.js'
import { useWorkspaceNavigation } from '../../../hooks/useWorkspaceNavigation.js'

export default function Favourites({ applications }) {
  const workspacePath = useWorkspaceNavigation()
  const { preferences: { favourites } } = usePersonalisation()
  const visible = favourites.map(id => applications.find(app => app.id === id && app.canOpen)).filter(Boolean)
  return (
    <section aria-labelledby="workspace-favourites" className="space-y-3">
      <h2 id="workspace-favourites" className="workspace-section-title">Favourites</h2>
      {visible.length ? <ApplicationGrid applications={visible} /> : (
        <WorkspaceEmptyState icon="star" title="No favourites yet" description="Star an application to keep it here.">
          <Link className="inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-semibold text-accent hover:bg-panel"
            to={workspacePath('apps')}>Browse Apps</Link>
        </WorkspaceEmptyState>
      )}
    </section>
  )
}
