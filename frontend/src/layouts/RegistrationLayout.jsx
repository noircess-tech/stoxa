import { useEffect } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { registrationPaths } from '../constants/routePaths.js'
import RegistrationStepper from '../modules/organisation-onboarding/components/OnboardingStepper.jsx'

export default function RegistrationLayout() {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()
  const activeStep = Object.keys(registrationPaths).find(step => registrationPaths[step] === pathname)

  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0)
  }, [navigationType, pathname])

  return (
    <main className="registration-layout">
      <RegistrationStepper activeStep={activeStep} />
      <section className="registration-panel public-glass">
        <Outlet />
      </section>
    </main>
  )
}
