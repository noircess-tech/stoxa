import { useEffect, useRef } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router-dom'
import StepTransition from '../components/animations/StepTransition.jsx'
import { isOnboardingPreview, liveAccountUrl } from '../modules/onboarding-preview/previewConfig.js'

export default function OnboardingLayout({ progress }) {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()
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
              <strong className="text-heading">Onboarding preview.</strong> Uses sample details. Email, payment, and activation are simulated.
            </p>
            <a className="text-action text-sm" href={liveAccountUrl}>Exit to live registration</a>
          </div>
        </aside>
      )}
      <main className={progress ? 'registration-layout' : 'mx-auto max-w-4xl p-4 sm:p-8'}>
        {progress}
        <section ref={panel} className="registration-panel public-glass">
          <StepTransition step={pathname}><Outlet /></StepTransition>
        </section>
      </main>
    </div>
  )
}
