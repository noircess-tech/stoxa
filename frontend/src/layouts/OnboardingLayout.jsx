import { useEffect, useRef } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router-dom'
import StepTransition from '../components/animations/StepTransition.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { isOnboardingPreview, liveAccountUrl } from '../modules/onboarding-preview/previewConfig.js'
import SignOutButton from '../modules/sessions/components/SignOutButton.jsx'

export default function OnboardingLayout({ progress }) {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()
  const { state: { csrfToken } } = useAuth()
  const panel = useRef(null)

  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0)
    panel.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [navigationType, pathname])

  return (
    <div className="public-background min-h-dvh">
      {isOnboardingPreview && (
        <aside className="border-b border-accent/30 bg-canvas">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
            <p className="text-sm text-body">
              <strong className="text-heading">Local onboarding preview.</strong> Uses sample details and simulated payments.
            </p>
            <a className="text-action text-sm" href={liveAccountUrl}>Exit to live registration</a>
          </div>
        </aside>
      )}
      <main className={progress ? 'registration-layout' : 'mx-auto max-w-4xl p-4 sm:p-8'}>
        {progress}
        <section ref={panel} className="registration-panel public-glass">
          {!isOnboardingPreview && csrfToken && (
            <div className="mb-4 flex justify-end"><SignOutButton /></div>
          )}
          <StepTransition step={pathname}><Outlet /></StepTransition>
        </section>
      </main>
    </div>
  )
}
