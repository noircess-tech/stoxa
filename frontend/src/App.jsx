import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { previewPlans } from '../../shared/onboarding/plans.mjs'
import { firstAvailableStep, registrationSteps } from '../../shared/onboarding/registration.mjs'
import { legalPaths, publicPaths, registrationPaths, withPreferredPlan } from './constants/routePaths.js'
import { RegistrationProvider } from './context/RegistrationContext.jsx'
import PublicLayout from './layouts/PublicLayout.jsx'
import RegistrationLayout from './layouts/RegistrationLayout.jsx'
import LoginPage from './modules/authentication/pages/LoginPage.jsx'
import RegisterPage from './modules/authentication/pages/RegisterPage.jsx'
import VerifyEmailPage from './modules/authentication/pages/VerifyEmailPage.jsx'
import AboutPage from './modules/landing/pages/AboutPage.jsx'
import ContactPage from './modules/landing/pages/ContactPage.jsx'
import FeaturesPage from './modules/landing/pages/FeaturesPage.jsx'
import LandingPage from './modules/landing/pages/LandingPage.jsx'
import NotFoundPage from './modules/landing/pages/NotFoundPage.jsx'
import PricingPage from './modules/landing/pages/PricingPage.jsx'
import { legalDocuments } from './modules/legal/data/legalDocuments.js'
import LegalDocumentPage from './modules/legal/pages/LegalDocumentPage.jsx'
import { useRegistration } from './modules/organisation-onboarding/hooks/useOrganisationRegistration.js'
import OrganisationRegistrationPage from './modules/organisation-onboarding/pages/OrganisationRegistrationPage.jsx'
import SubscriptionSelectionPage from './modules/subscriptions/pages/SubscriptionSelectionPage.jsx'

const registrationScreens = {
  account: RegisterPage,
  verify: VerifyEmailPage,
  organisation: OrganisationRegistrationPage,
  plan: SubscriptionSelectionPage,
}

function RegistrationEntry() {
  const { search } = useLocation()
  return <Navigate to={{ pathname: registrationPaths.account, search }} replace />
}

function RegistrationStep({ step }) {
  const { state } = useRegistration()
  const { search } = useLocation()
  const preferredCode = new URLSearchParams(search).get('plan')
  const preferredPlan = previewPlans.find(plan => plan.code === preferredCode)
  const allowedStep = firstAvailableStep(state)
  const stepIndex = registrationSteps.findIndex(({ id }) => id === step)
  const allowedIndex = registrationSteps.findIndex(({ id }) => id === allowedStep)

  if (stepIndex > allowedIndex) {
    return <Navigate to={withPreferredPlan(registrationPaths[allowedStep], preferredPlan?.code)} replace />
  }

  const Screen = registrationScreens[step]
  return <Screen preferredPlan={preferredPlan} />
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <RegistrationProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<LandingPage />} />
            <Route path={publicPaths.features} element={<FeaturesPage />} />
            <Route path={publicPaths.pricing} element={<PricingPage />} />
            <Route path={publicPaths.about} element={<AboutPage />} />
            <Route path={publicPaths.contact} element={<ContactPage />} />
            <Route path={publicPaths.signIn} element={<LoginPage />} />
            {Object.entries(legalPaths).map(([id, path]) => (
              <Route key={id} path={path} element={<LegalDocumentPage document={legalDocuments[id]} />} />
            ))}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route path="/auth/register" element={<RegistrationEntry />} />
          <Route element={<RegistrationLayout />}>
            {registrationSteps.map(({ id }) => (
              <Route key={id} path={registrationPaths[id]} element={<RegistrationStep step={id} />} />
            ))}
          </Route>
        </Routes>
      </RegistrationProvider>
    </BrowserRouter>
  )
}
