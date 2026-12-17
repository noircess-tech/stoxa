import { getOwnerSession } from '../../authentication/services/authApi.js'
import { sessionEpoch } from '../services/sessionEvents.js'
import { isNative, isMobileExperience } from '../../../mobile/platform.js'
import SplashScreen from '../../../mobile/screens/SplashScreen.jsx'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { matchPath, Navigate, useLocation, useNavigate } from 'react-router-dom'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { accountPaths, activationStatusRoute, complimentaryActivationRoute, organisationDashboardRoute, organisationWorkspaceRoute, paymentStatusRoute, publicPaths, registrationPaths, workspaceDirectRoute, workspaceDirectRoutes } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { isDirectWorkspacePreview, isOnboardingPreview, isSitePreview } from '../../onboarding-preview/previewConfig.js'
import { getOnboardingResume } from '../../organisation-onboarding/services/onboardingResume.js'
import { workspacePreferenceKey } from '../../workspace/features/personalisation/usePersonalisation.js'
import { preferredWorkspaceLanding } from '../../workspace/utils/landingPreference.js'
import SessionExpiryDialog from '../components/SessionExpiryDialog.jsx'
import { useSession } from '../hooks/useSession.js'
import { useSessionRefresh } from '../hooks/useSessionRefresh.js'
import { sessionExpiredEvent } from '../services/sessionEvents.js'

const onboardingBypassedPaths = [
  registrationPaths.organisation, registrationPaths.organisationReview, registrationPaths.organisationSuccess,
  registrationPaths.plan, registrationPaths.billing, registrationPaths.configuration, registrationPaths.planReview, registrationPaths.checkout,
  paymentStatusRoute, activationStatusRoute, complimentaryActivationRoute, accountPaths.subscription,
]

const protectedPaths = [
  ...onboardingBypassedPaths,
  organisationWorkspaceRoute, workspaceDirectRoutes, accountPaths.sessions,
]

function AdminPreviewRedirect({ session, to, finishResume }) {
  useEffect(() => {
    if (session) finishResume(session)
  }, [finishResume, session])
  return <Navigate to={to} replace />
}

function isRegistrationEntry(pathname) {
  return pathname === registrationPaths.account || pathname === registrationPaths.verify
}

function resumeDestination(path, returnTo) {
  if (returnTo?.registrationReview && isRegistrationEntry(returnTo.pathname)) {
    return { pathname: returnTo.pathname, search: returnTo.search }
  }
  if (returnTo?.pathname === accountPaths.subscription && matchPath(organisationDashboardRoute, path)) return accountPaths.subscription
  if ([registrationPaths.configuration, registrationPaths.planReview].includes(returnTo?.pathname) &&
      [registrationPaths.configuration, registrationPaths.planReview, registrationPaths.checkout].includes(path)) return returnTo.pathname
  if (returnTo?.pathname === registrationPaths.checkout && matchPath(paymentStatusRoute, path)) return registrationPaths.checkout
  const requestedPath = returnTo?.pathname
  const workspace = matchPath(organisationDashboardRoute, path)
  const requestedWorkspace = typeof requestedPath === 'string' && matchPath(organisationWorkspaceRoute, requestedPath)
  const sameWorkspace = workspace && requestedWorkspace && workspace.params.organisationId === requestedWorkspace.params.organisationId
  if (requestedPath !== path && !sameWorkspace) return path
  return {
    pathname: requestedPath,
    search: typeof returnTo.search === 'string' && returnTo.search.startsWith('?') ? returnTo.search : '',
    hash: typeof returnTo.hash === 'string' && returnTo.hash.startsWith('#') ? returnTo.hash : '',
  }
}

function ResumeStatus({ error, onRetry, onSignIn, restoring = false }) {
  if (isMobileExperience()) return <SplashScreen restoring={restoring} error={error} onRetry={onRetry} onSignIn={onSignIn} />
  return (
    <main className="public-background grid min-h-dvh place-items-center px-4 py-8">
      <Card className="w-full max-w-lg space-y-4">
        <h1 className="text-2xl font-bold text-heading">Opening your STOXA workspace</h1>
        {error ? <ErrorMessage>{error}</ErrorMessage> : (
          <p className="flex items-center gap-2 text-sm" role="status"><Spinner label={null} /> Checking where you left off…</p>
        )}
        {error && (
          <div className="flex flex-wrap gap-3">
            {onRetry && <Button onClick={onRetry}>Try again</Button>}
            {onSignIn && <Button variant="secondary" onClick={onSignIn}>Sign in again</Button>}
          </div>
        )}
      </Card>
    </main>
  )
}

function ResumeOnboarding({ onSignIn, returnTo }) {
  const { state: { signInSession, account }, finishResume } = useAuth()
  const { restoreSelection } = useSubscription()
  const navigate = useNavigate()
  const [attempt, setAttempt] = useState(0)
  const [failure, setFailure] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    const returningToSessions = returnTo?.pathname === accountPaths.sessions
    const resume = returningToSessions
      ? Promise.resolve({ path: accountPaths.sessions })
      : getOnboardingResume(signInSession.organisationId, controller.signal)
    resume.then(
      ({ path, selection }) => {
        if (controller.signal.aborted) return
        if (!returningToSessions) restoreSelection(selection)
        finishResume(signInSession)
        const landingPath = !returnTo?.pathname && matchPath(organisationDashboardRoute, path)
          ? preferredWorkspaceLanding(
            workspacePreferenceKey(signInSession.organisationId, account?.email), path,
          ) : path
        navigate(resumeDestination(landingPath, returnTo), {
          replace: true, state: returnTo?.registrationReview ? { registrationReview: true } : undefined,
        })
      },
      error => {
        if (!controller.signal.aborted) setFailure({ attempt, error })
      },
    )
    return () => controller.abort()
  }, [account?.email, attempt, finishResume, navigate, restoreSelection, returnTo, signInSession])

  const error = failure?.attempt === attempt ? failure.error : null
  if (error?.status === 403) return <Navigate to={publicPaths.unauthorized} replace />
  return <ResumeStatus restoring error={error?.status === 401 ? 'Your session expired. Sign in to continue.' : error?.message}
    onRetry={error?.status === 401 ? undefined : () => setAttempt(previous => previous + 1)} onSignIn={onSignIn} />
}

export default function OnboardingRoute({ children }) {
  const location = useLocation()
  const { pathname } = location
  const navigate = useNavigate()
  const { state, clearSignIn, finishResume } = useAuth()
  const welcomePage = isMobileExperience() && (pathname === '/' || pathname === '/welcome')
  const signInPage = pathname === publicPaths.signIn || welcomePage
  const protectedPage = protectedPaths.some(path => matchPath(path, pathname))
  const registrationReview = isRegistrationEntry(pathname) && location.state?.registrationReview === true
  const enabled = (!isOnboardingPreview || isDirectWorkspacePreview || (isSitePreview && signInPage)) &&
    (signInPage || protectedPage || registrationReview)
  const session = useSession(enabled)
  const [dismissedExpiry, setDismissedExpiry] = useState(null)
  const returnTo = useMemo(() => protectedPage || registrationReview ? {
    pathname, search: location.search, hash: location.hash, registrationReview,
  } : location.state?.returnTo, [location.hash, location.search, location.state, pathname, protectedPage, registrationReview])

  const goToSignIn = useCallback((sessionExpired, epoch) => {
    if (!clearSignIn(epoch, sessionExpired ? 'expired' : null)) return
    if (enabled) navigate(publicPaths.signIn, { replace: true, state: { sessionExpired, returnTo } })
  }, [clearSignIn, enabled, navigate, returnTo])
  const expireSession = useCallback(epoch => goToSignIn(true, epoch), [goToSignIn])
  const renewal = useSessionRefresh(!isOnboardingPreview, expireSession)

  useEffect(() => {
    if (isOnboardingPreview || !state.csrfToken) return
    const onExpired = event => expireSession(event.detail)
    window.addEventListener(sessionExpiredEvent, onExpired)
    return () => window.removeEventListener(sessionExpiredEvent, onExpired)
  }, [expireSession, state.csrfToken])

  useEffect(() => {
    if (!isNative || !state.csrfToken) return
    let controller
    const validate = () => {
      controller?.abort()
      controller = new AbortController()
      const signal = controller.signal
      const epoch = sessionEpoch()
      getOwnerSession(signal).then(result => {
        if (!signal.aborted && result.signedOut) expireSession(epoch)
      }).catch(() => {})
    }
    window.addEventListener('stoxa:foreground', validate)
    window.addEventListener('online', validate)
    return () => { controller?.abort(); window.removeEventListener('stoxa:foreground', validate); window.removeEventListener('online', validate) }
  }, [state.csrfToken, expireSession])

  const returnToSignIn = () => goToSignIn(false)

  if (session.checking) return <ResumeStatus />
  const isAdminPreview = state.signInSession?.accessMode === 'ADMIN_PREVIEW'
  if (enabled && isAdminPreview) {
    const requestedWorkspace = typeof returnTo?.pathname === 'string' && matchPath(workspaceDirectRoutes, returnTo.pathname)
      ? { pathname: returnTo.pathname, search: returnTo.search ?? '', hash: returnTo.hash ?? '' }
      : workspaceDirectRoute
    const onBypassedPath = onboardingBypassedPaths.some(path => matchPath(path, pathname))
    if (state.resumePending || signInPage || onBypassedPath) {
      return <AdminPreviewRedirect session={state.resumePending ? state.signInSession : null} to={requestedWorkspace} finishResume={finishResume} />
    }
  }
  if (enabled && state.signInSession && (state.resumePending || signInPage)) {
    return <ResumeOnboarding onSignIn={returnToSignIn} returnTo={returnTo} />
  }
  if (enabled && protectedPage && session.signedOut) {
    const navigationState = state.signedOutReason === 'logout' ? { signedOut: true } : {
      returnTo, sessionExpired: state.signedOutReason === 'expired',
    }
    return <Navigate to={publicPaths.signIn} state={navigationState} replace />
  }
  if (enabled && (protectedPage || welcomePage) && session.error) {
    return <ResumeStatus error={session.error} onRetry={session.retry} onSignIn={returnToSignIn} />
  }
  return (
    <>
      {children}
      <SessionExpiryDialog session={renewal}
        open={enabled && protectedPage && renewal.secondsLeft != null && dismissedExpiry !== renewal.expiry}
        onClose={() => { if (!renewal.pending) setDismissedExpiry(renewal.expiry) }} />
    </>
  )
}
