import { useEffect, useRef } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router-dom'
import StepTransition from '../components/animations/StepTransition.jsx'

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
      <main className={progress ? 'registration-layout' : 'mx-auto max-w-4xl p-4 sm:p-8'}>
        {progress}
        <section ref={panel} className="registration-panel public-glass">
          <StepTransition step={pathname}><Outlet /></StepTransition>
        </section>
      </main>
    </div>
  )
}
