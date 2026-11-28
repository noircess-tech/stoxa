import { useEffect, useState } from 'react'
import { matchPath, Navigate, useLocation, useNavigate } from 'react-router-dom'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { activationStatusRoute, organisationDashboardRoute, paymentStatusRoute, publicPaths, registrationPaths } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { isOnboardingPreview } from '../../onboarding-preview/previewConfig.js'
import { getOnboardingResume } from '../../organisation-onboarding/services/onboardingResume.js'
import { useSession } from '../hooks/useSession.js'

const protectedPaths = [
  registrationPaths.organisation, registrationPaths.organisationReview, registrationPaths.organisationSuccess,
  registrationPaths.plan, registrationPaths.billing, registrationPaths.checkout,
  paymentStatusRoute, activationStatusRoute, organisationDashboardRoute,
]

function ResumeStatus({ error, onRetry, onSignIn }) {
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

function ResumeOnboarding({ onSignIn }) {
  const { state: { signInSession }, finishResume } = useAuth()
  const { restoreSelection } = useSubscription()
  const navigate = useNavigate()
  const [attempt, setAttempt] = useState(0)
  const [failure, setFailure] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    getOnboardingResume(signInSession.organisationId, controller.signal).then(
      ({ path, selection }) => {
        if (controller.signal.aborted) return
        restoreSelection(selection)
        finishResume(signInSession)
        navigate(path, { replace: true })
      },
      error => {
        if (!controller.signal.aborted) setFailure({ attempt, error })
      },
    )
    return () => controller.abort()
  }, [attempt, finishResume, navigate, restoreSelection, signInSession])

  const error = failure?.attempt === attempt ? failure.error : null
  if (error?.status === 403) return <Navigate to={publicPaths.unauthorized} replace />
  return <ResumeStatus error={error?.status === 401 ? 'Your session expired. Sign in to continue.' : error?.message}
    onRetry={error?.status === 401 ? undefined : () => setAttempt(previous => previous + 1)} onSignIn={onSignIn} />
}

export default function OnboardingRoute({ children }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { state, clearSignIn } = useAuth()
  const signInPage = pathname === publicPaths.signIn
  const protectedPage = protectedPaths.some(path => matchPath(path, pathname))
  const enabled = !isOnboardingPreview && (signInPage || protectedPage)
  const session = useSession(enabled)

  function returnToSignIn() {
    session.markSignedOut()
    clearSignIn()
    navigate(publicPaths.signIn, { replace: true })
  }

  if (session.checking) return <ResumeStatus />
  if (enabled && state.signInSession && (state.resumePending || signInPage)) {
    return <ResumeOnboarding onSignIn={returnToSignIn} />
  }
  if (enabled && protectedPage && session.signedOut) return <Navigate to={publicPaths.signIn} replace />
  if (enabled && protectedPage && session.error) {
    return <ResumeStatus error={session.error} onRetry={session.retry} onSignIn={returnToSignIn} />
  }
  return children
}
