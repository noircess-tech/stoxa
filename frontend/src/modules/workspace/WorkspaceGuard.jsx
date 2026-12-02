import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom'
import { publicPaths, registrationPaths } from '../../constants/routePaths.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { isOnboardingPreview } from '../onboarding-preview/previewConfig.js'
import { useRegistration } from '../organisation-onboarding/hooks/useOrganisationRegistration.js'
import WorkspaceError from './components/WorkspaceError.jsx'
import WorkspaceLoading from './components/WorkspaceLoading.jsx'
import { WorkspaceProvider } from './context/WorkspaceContext.jsx'
import { useWorkspaceData } from './hooks/useWorkspaceData.js'

export default function WorkspaceGuard() {
  const { organisationId } = useParams()
  const { pathname, search, hash } = useLocation()
  const { state: { csrfToken, account, signInSession } } = useAuth()
  const { state: { organisation } } = useRegistration()
  const allowedPreview = !isOnboardingPreview || organisation?.organisationId === organisationId
  const { workspace, status, retry } = useWorkspaceData(allowedPreview && csrfToken ? organisationId : undefined)

  if (!allowedPreview) return <Navigate to={registrationPaths.account} replace />
  if (!csrfToken || status === 'sign-in') {
    return <Navigate to={publicPaths.signIn} replace state={{ returnTo: { pathname, search, hash } }} />
  }
  if (!status) return <WorkspaceLoading />
  if (!workspace) return <WorkspaceError status={status} onRetry={status === 'forbidden' ? undefined : retry} />

  return (
    <WorkspaceProvider key={organisationId} workspace={workspace} retry={retry} account={account}
      memberRole={signInSession?.organisationId === organisationId ? signInSession.role : null}>
      <Outlet />
    </WorkspaceProvider>
  )
}
