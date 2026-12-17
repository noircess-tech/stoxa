import { LayoutGroup } from 'framer-motion'
import { workspaceDockDestinations } from '../../config/navigation.config.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'
import DockItem from './DockItem.jsx'

function Dock({ destinations, resolvePath, label }) {
  return (
    <nav aria-label={label}
      className="workspace-dock fixed bottom-[calc(.75rem+env(safe-area-inset-bottom))] left-1/2 z-30
        w-[min(calc(100%_-_1.5rem),33rem)] -translate-x-1/2 rounded-full p-1.5
        sm:bottom-[calc(1.5rem+env(safe-area-inset-bottom))] sm:p-2">
      <LayoutGroup>
        <ul className="grid gap-1 sm:gap-2" style={{ gridTemplateColumns: `repeat(${destinations.length}, minmax(0, 1fr))` }}>
          {destinations.map(destination => (
            <li key={destination.id} className="min-w-0">
              <DockItem destination={destination} to={resolvePath(destination.path)} />
            </li>
          ))}
        </ul>
      </LayoutGroup>
    </nav>
  )
}

function OrganisationDock() {
  const workspacePath = useWorkspaceNavigation()
  return <Dock destinations={workspaceDockDestinations} resolvePath={workspacePath} label="Workspace navigation" />
}

export default function FloatingDock({ destinations, resolvePath, label = 'Workspace navigation' }) {
  if (destinations && resolvePath) return <Dock destinations={destinations} resolvePath={resolvePath} label={label} />
  return <OrganisationDock />
}
