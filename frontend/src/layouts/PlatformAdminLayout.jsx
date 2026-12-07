import { useEffect } from 'react'
import { MotionConfig } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import FloatingDock from '../modules/workspace/components/dock/FloatingDock.jsx'
import { PersonalisationContext, usePersonalisationState } from '../modules/workspace/features/personalisation/usePersonalisation.js'
import { useResolvedWorkspaceTheme } from '../modules/workspace/features/personalisation/useResolvedWorkspaceTheme.js'
import WorkspaceLayout from '../modules/workspace/layouts/WorkspaceLayout.jsx'
import '../modules/workspace/layouts/workspace.css'
import { adminDockDestinations, adminPath } from '../modules/administration/config/adminNavigation.js'
import { rememberWorkspaceVisit } from '../modules/workspace/utils/landingPreference.js'
import AdminHeader from '../modules/administration/components/AdminHeader.jsx'
import { useAdminAuth } from '../modules/admin-authentication/context/AdminAuthContext.jsx'

const noPinnedApps = new Set()

function AdminCanvas({ children }) {
  const { pathname } = useLocation()
  const { state } = useAdminAuth()
  const storageKey = state.adminId ? `stoxa:admin:appearance:${state.adminId}` : null
  const personalisation = usePersonalisationState(storageKey, noPinnedApps)
  const { theme, reduceMotion, raisedGlass, transparency, displayDensity, highContrast, language } = personalisation.preferences
  const resolvedTheme = useResolvedWorkspaceTheme(theme)
  useEffect(() => rememberWorkspaceVisit(storageKey, pathname, adminPath()), [storageKey, pathname])

  return (
    <PersonalisationContext.Provider value={personalisation}>
      <div className="workspace-shell relative isolate min-h-dvh bg-canvas text-body"
        data-theme={resolvedTheme} data-surface={raisedGlass ? 'glass' : 'flat'}
        data-transparency={raisedGlass && transparency ? 'on' : 'off'}
        data-density={displayDensity} data-contrast={highContrast ? 'high' : 'normal'}
        data-language={language} data-reduced-motion={reduceMotion || undefined}>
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
