import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom'
import { organisationDashboardPath, publicPaths, registrationPaths } from '../../constants/routePaths.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { isOnboardingPreview } from '../onboarding-preview/previewConfig.js'
import { useRegistration } from '../organisation-onboarding/hooks/useOrganisationRegistration.js'
import WorkspaceError from './components/WorkspaceError.jsx'
import WorkspaceLoading from './components/WorkspaceLoading.jsx'
import { WorkspaceProvider } from './context/WorkspaceContext.jsx'
import { useWorkspaceData } from './hooks/useWorkspaceData.js'

export default function WorkspaceGuard() {
  const { organisationId: routeOrganisationId } = useParams()
  const { pathname, search, hash } = useLocation()
  const { state: { csrfToken, account, signInSession } } = useAuth()
  const { state: { organisation } } = useRegistration()
  const isAdminPreview = signInSession?.accessMode === 'ADMIN_PREVIEW' && Boolean(signInSession?.administrator?.role)
  const organisationId = routeOrganisationId ?? (isAdminPreview ? signInSession?.organisationId : undefined)
  const allowedPreview = !isOnboardingPreview || organisation?.organisationId === organisationId
  const foreignAdminTarget = isAdminPreview && Boolean(routeOrganisationId) && routeOrganisationId !== signInSession?.organisationId
  const { workspace, status, retry } = useWorkspaceData(
    allowedPreview && csrfToken && !foreignAdminTarget ? organisationId : undefined,
    { adminPreview: isAdminPreview },
  )

  if (!allowedPreview) return <Navigate to={registrationPaths.account} replace />
  if (!csrfToken || status === 'sign-in') {
    return <Navigate to={publicPaths.signIn} replace state={{ returnTo: { pathname, search, hash } }} />
  }
  if (!routeOrganisationId && !isAdminPreview) {
    return <Navigate to={signInSession?.organisationId ? organisationDashboardPath(signInSession.organisationId) : registrationPaths.organisation} replace />
  }
  if (foreignAdminTarget) return <WorkspaceError status="forbidden" />
  if (!status) return <WorkspaceLoading />
  if (!workspace) return <WorkspaceError status={status} onRetry={status === 'forbidden' ? undefined : retry} />

  const verifiedAdminPreview = isAdminPreview && workspace.accessMode === 'ADMIN_PREVIEW'
    ? workspace.administrator ?? signInSession.administrator
    : null

  return (
    <WorkspaceProvider key={organisationId} workspace={workspace} retry={retry} account={account}
      adminPreview={verifiedAdminPreview}
      memberRole={signInSession?.organisationId === organisationId ? signInSession.role : null}>
      <Outlet />
    </WorkspaceProvider>
  )
}
