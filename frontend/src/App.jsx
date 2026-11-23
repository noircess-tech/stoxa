import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { firstAvailableStep, registrationSteps } from '../../shared/onboarding/registration.mjs'
import { registrationPaths } from './constants/routePaths.js'
import { RegistrationProvider } from './context/RegistrationContext.jsx'
import PublicLayout from './layouts/PublicLayout.jsx'
import RegistrationLayout from './layouts/RegistrationLayout.jsx'
import RegisterPage from './modules/authentication/pages/RegisterPage.jsx'
import VerifyEmailPage from './modules/authentication/pages/VerifyEmailPage.jsx'
import LandingPage from './modules/landing/pages/LandingPage.jsx'
import { useRegistration } from './modules/organisation-onboarding/hooks/useOrganisationRegistration.js'
import OrganisationRegistrationPage from './modules/organisation-onboarding/pages/OrganisationRegistrationPage.jsx'
import SubscriptionSelectionPage from './modules/subscriptions/pages/SubscriptionSelectionPage.jsx'

const registrationScreens = {
  account: RegisterPage,
  verify: VerifyEmailPage,
  organisation: OrganisationRegistrationPage,
  plan: SubscriptionSelectionPage,
}

function RegistrationStep({ step }) {
  const { state } = useRegistration()
  const allowedStep = firstAvailableStep(state)
  const stepIndex = registrationSteps.findIndex(({ id }) => id === step)
  const allowedIndex = registrationSteps.findIndex(({ id }) => id === allowedStep)

  if (stepIndex > allowedIndex) {
    return <Navigate to={registrationPaths[allowedStep]} replace />
  }

  const Screen = registrationScreens[step]
  return <Screen />
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <RegistrationProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<LandingPage />} />
          </Route>
          <Route element={<RegistrationLayout />}>
            {registrationSteps.map(({ id }) => (
              <Route key={id} path={registrationPaths[id]} element={<RegistrationStep step={id} />} />
            ))}
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </RegistrationProvider>
    </BrowserRouter>
  )
}
