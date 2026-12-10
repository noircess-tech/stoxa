import { useLayoutEffect, useRef } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router-dom'
import StepTransition from '../components/animations/StepTransition.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { isOnboardingPreview } from '../modules/onboarding-preview/previewConfig.js'
import { isMobileExperience } from '../mobile/platform.js'
import MobileBrand from '../mobile/screens/MobileBrand.jsx'
import SignOutButton from '../modules/sessions/components/SignOutButton.jsx'

export default function OnboardingLayout({ progress, wide = false }) {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()
  const { state: { csrfToken } } = useAuth()
  const panel = useRef(null)

  useLayoutEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0)
    // Do not steal focus from an interactive control (including a restored
    // history entry) while initial subscription data is rendering.
    const active = document.activeElement
    if (!panel.current?.contains(active) || active === document.body) {
      panel.current?.querySelector('h1')?.focus({ preventScroll: true })
    }
  }, [navigationType, pathname])

  if (isMobileExperience() && !isOnboardingPreview) return <div className="stoxa-mobile-entry stoxa-mobile-onboarding subscription-billing-theme">
    <header className="stoxa-mobile-form-header"><MobileBrand compact/>{csrfToken&&<SignOutButton/>}</header>
    <main className="stoxa-mobile-onboarding-main">{progress}<section ref={panel} className="registration-panel stoxa-mobile-registration-panel"><StepTransition step={pathname}><Outlet /></StepTransition></section></main>
    <p className="stoxa-entry-credit">Powered by NOIRCESS</p>
  </div>
  return (
    <div className="public-background subscription-billing-theme min-h-dvh">
      <main className={progress ? `registration-layout${wide ? ' registration-layout-wide' : ''}` : 'mx-auto max-w-4xl p-4 sm:p-8'}>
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
