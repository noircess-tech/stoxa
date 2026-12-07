import { MotionConfig } from 'framer-motion'
import FloatingDock from '../modules/workspace/components/dock/FloatingDock.jsx'
import { PersonalisationContext, usePersonalisationState } from '../modules/workspace/features/personalisation/usePersonalisation.js'
import { useResolvedWorkspaceTheme } from '../modules/workspace/features/personalisation/useResolvedWorkspaceTheme.js'
import WorkspaceLayout from '../modules/workspace/layouts/WorkspaceLayout.jsx'
import '../modules/workspace/layouts/workspace.css'
import { adminDockDestinations, adminPath } from '../modules/administration/config/adminNavigation.js'
import AdminHeader from '../modules/administration/components/AdminHeader.jsx'
import { useAdminAuth } from '../modules/admin-authentication/context/AdminAuthContext.jsx'

const noPinnedApps = new Set()

function AdminCanvas({ children }) {
  const { state } = useAdminAuth()
  const storageKey = state.adminId ? `stoxa:admin:appearance:${state.adminId}` : null
  const personalisation = usePersonalisationState(storageKey, noPinnedApps)
  const { theme, reduceMotion } = personalisation.preferences
  const resolvedTheme = useResolvedWorkspaceTheme(theme)

  return (
    <PersonalisationContext.Provider value={personalisation}>
      <div className="workspace-shell relative isolate min-h-dvh bg-canvas text-body"
        data-theme={resolvedTheme} data-reduced-motion={reduceMotion || undefined}>
        <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>{children}</MotionConfig>
      </div>
    </PersonalisationContext.Provider>
  )
}

function AdminDock() {
  return <FloatingDock destinations={adminDockDestinations} resolvePath={adminPath} label="Admin navigation" />
}

export default function PlatformAdminLayout() {
  return <WorkspaceLayout Canvas={AdminCanvas} Header={AdminHeader} Dock={AdminDock} Dialog={null} />
}
