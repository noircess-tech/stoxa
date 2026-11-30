import { LayoutGroup } from 'framer-motion'
import { workspaceDestinations } from '../../config/navigation.config.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'
import DockItem from './DockItem.jsx'

export default function FloatingDock() {
  const workspacePath = useWorkspaceNavigation()
  return (
    <nav aria-label="Workspace navigation"
      className="workspace-dock fixed bottom-[calc(.75rem+env(safe-area-inset-bottom))] left-1/2 z-30 w-[min(calc(100%-1.25rem),30rem)] -translate-x-1/2 rounded-[1.35rem] p-1.5 sm:bottom-6 sm:p-2">
      <LayoutGroup>
        <ul className="grid grid-cols-6 gap-1 sm:gap-2">
          {workspaceDestinations.map(destination => (
            <li key={destination.id} className="min-w-0">
              <DockItem destination={destination} to={workspacePath(destination.path)} />
            </li>
          ))}
        </ul>
      </LayoutGroup>
    </nav>
  )
}
