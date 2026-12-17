import { useLocation } from 'react-router-dom'
import { registrationPaths, registrationStepFor } from '../constants/routePaths.js'
import RegistrationStepper from '../modules/organisation-onboarding/components/OnboardingStepper.jsx'
import OnboardingLayout from './OnboardingLayout.jsx'

export default function RegistrationLayout() {
  const { pathname } = useLocation()
  const routePath = pathname.toLowerCase().replace(/\/+$/, '')
  const activePage = Object.keys(registrationPaths).find(page => registrationPaths[page] === routePath)

  return <OnboardingLayout wide={activePage === 'plan' || activePage === 'configuration'}
    progress={<RegistrationStepper activeStep={registrationStepFor(activePage)} />} />
}
