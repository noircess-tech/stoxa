import { useAuth } from '../../../../context/AuthContext.jsx'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import AmbientBackground from './AmbientBackground.jsx'
import { PersonalisationContext, usePersonalisationState } from './usePersonalisation.js'

function PersonalisedWorkspace({ storageKey, children }) {
  const personalisation = usePersonalisationState(storageKey)
  const { background, ambient } = personalisation.preferences
  return (
    <PersonalisationContext.Provider value={personalisation}>
      <div className="organisation-workspace workspace-shell relative isolate min-h-dvh bg-canvas text-body"
        data-background={background}>
        {ambient && <AmbientBackground />}
        {children}
      </div>
    </PersonalisationContext.Provider>
  )
}

export default function AdaptiveCanvas({ children }) {
  const { workspace: { organisation } } = useWorkspace()
  const { state: { account } } = useAuth()
  const identity = account?.email?.trim().toLowerCase() ?? ''
  const storageKey = 'stoxa:workspace:' + JSON.stringify([organisation.id, identity])
  return <PersonalisedWorkspace key={storageKey} storageKey={storageKey}>{children}</PersonalisedWorkspace>
}
