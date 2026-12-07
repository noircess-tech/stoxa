import { MotionConfig } from 'framer-motion'
import { useApplicationAccess } from '../../hooks/useApplicationAccess.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { PersonalisationContext, usePersonalisationState, workspacePreferenceKey } from './usePersonalisation.js'
import { useResolvedWorkspaceTheme } from './useResolvedWorkspaceTheme.js'

function PersonalisedWorkspace({ storageKey, children }) {
  const availableIds = new Set(useApplicationAccess().filter(app => app.canOpen).map(app => app.id))
  const personalisation = usePersonalisationState(storageKey, availableIds)
  const { theme, reduceMotion } = personalisation.preferences
  const resolvedTheme = useResolvedWorkspaceTheme(theme)
  return (
    <PersonalisationContext.Provider value={personalisation}>
      <div className="workspace-shell relative isolate min-h-dvh bg-canvas text-body" data-theme={resolvedTheme}
        data-reduced-motion={reduceMotion || undefined}>
        <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>{children}</MotionConfig>
      </div>
    </PersonalisationContext.Provider>
  )
}

export default function AdaptiveCanvas({ children }) {
  const { workspace: { organisation }, account, demo } = useWorkspace()
  const storageKey = demo ? null : workspacePreferenceKey(organisation.id, account?.email)
  return <PersonalisedWorkspace key={storageKey} storageKey={storageKey}>{children}</PersonalisedWorkspace>
}
