import { useEffect } from 'react'
import { MotionConfig } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import { organisationDashboardPath } from '../../../../constants/routePaths.js'
import { useApplicationAccess } from '../../hooks/useApplicationAccess.js'
import { AccountMembershipsContext, useAccountMembershipsState } from '../../hooks/useAccountMemberships.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { PersonalisationContext, usePersonalisationState, workspacePreferenceKey } from './usePersonalisation.js'
import { useResolvedWorkspaceTheme } from './useResolvedWorkspaceTheme.js'
import { useDesktopWorkspace } from '../../layouts/useDesktopWorkspace.js'
import { rememberWorkspaceVisit } from '../../utils/landingPreference.js'

function PersonalisedWorkspace({ storageKey, homePath, children }) {
  const { pathname } = useLocation()
  const availableIds = new Set(useApplicationAccess().filter(app => app.canOpen).map(app => app.id))
  const personalisation = usePersonalisationState(storageKey, availableIds)
  const { theme, reduceMotion, raisedGlass, transparency, displayDensity, highContrast, language } = personalisation.preferences
  const resolvedTheme = useResolvedWorkspaceTheme(theme)
  const desktop = useDesktopWorkspace()
  const memberships = useAccountMembershipsState(desktop)
  useEffect(() => rememberWorkspaceVisit(storageKey, pathname, homePath), [storageKey, pathname, homePath])
  return (
    <PersonalisationContext.Provider value={personalisation}>
      <div className="workspace-shell relative isolate min-h-dvh bg-canvas text-body" data-theme={resolvedTheme} data-desktop={desktop || undefined}
        data-surface={raisedGlass ? 'glass' : 'flat'}
        data-transparency={raisedGlass && transparency ? 'on' : 'off'}
        data-density={displayDensity} data-contrast={highContrast ? 'high' : 'normal'}
        data-language={language} data-reduced-motion={reduceMotion || undefined}>
        <AccountMembershipsContext.Provider value={memberships}>
          <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>{children}</MotionConfig>
        </AccountMembershipsContext.Provider>
      </div>
    </PersonalisationContext.Provider>
  )
}

export default function AdaptiveCanvas({ children }) {
  const { workspace: { organisation }, account, demo } = useWorkspace()
  const storageKey = demo ? null : workspacePreferenceKey(organisation.id, account?.email)
  return <PersonalisedWorkspace key={storageKey} storageKey={storageKey}
    homePath={organisationDashboardPath(organisation.id)}>{children}</PersonalisedWorkspace>
}
