import { Pin } from 'lucide-react'
import ApplicationGrid from '../../../components/applications/ApplicationGrid.jsx'
import { usePersonalisation } from '../../../features/personalisation/usePersonalisation.js'

export default function Favourites({ applications }) {
  const { preferences: { favourites } } = usePersonalisation()
  const visible = favourites.map(id => applications.find(app => app.id === id && app.canOpen)).filter(Boolean)
  return (
    <section aria-labelledby="workspace-favourites" className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="workspace-favourites" className="workspace-section-title">Pinned apps</h2>
        <span className="inline-flex items-center gap-1.5 text-sm"><Pin size={15} strokeWidth={1.5} aria-hidden="true" />Personal shortcuts</span>
      </header>
      <p id="pinned-app-reorder-instructions" className="sr-only">
        Drag an app to reorder it. On its pin control, press Alt and the left or right arrow key to move it.
      </p>
      {visible.length ? <ApplicationGrid applications={visible} pinned menuId="pinnedApps" /> : (
        <p className="text-sm">Pin the applications you want to keep close at hand.</p>
      )}
    </section>
  )
}
