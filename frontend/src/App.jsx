import { isMobileExperience } from './mobile/platform.js'
import MobileLifecycle from './mobile/native/MobileLifecycle.jsx'
import './mobile/mobile.css'
import WelcomeScreen from './mobile/screens/WelcomeScreen.jsx'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { previewPlans } from '../../shared/onboarding/plans.mjs'
import { firstAvailableStep } from '../../shared/onboarding/registration.mjs'
import {
  accountPaths, activationStatusRoute, complimentaryActivationRoute, legalPaths, organisationDashboardPath, organisationWorkspaceRoute, passwordResetPaths, paymentStatusRoute, productModulesPath, publicPaths, registrationPaths, renewalReturnRoute,
  registrationStepFor, webRegistrationSteps, withPreferredPlan, workspaceDirectRoute, workspaceDirectRoutes,
} from './constants/routePaths.js'
import { useAuth } from './context/AuthContext.jsx'
import Button from './components/ui/Button.jsx'
import Spinner from './components/ui/Spinner.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { RegistrationProvider } from './context/RegistrationContext.jsx'
import { SubscriptionProvider, useSubscription } from './context/SubscriptionContext.jsx'
import AuthLayout from './layouts/AuthLayout.jsx'
import OnboardingLayout from './layouts/OnboardingLayout.jsx'
import OrganisationLayout from './layouts/OrganisationLayout.jsx'
import PasswordResetLayout from './layouts/PasswordResetLayout.jsx'
import PublicLayout from './layouts/PublicLayout.jsx'
import RegistrationLayout from './layouts/RegistrationLayout.jsx'
import OnboardingStatusPage from './modules/activation/pages/OnboardingStatusPage.jsx'
import ComplimentaryActivationPage from './modules/activation/pages/ComplimentaryActivationPage.jsx'
import ForgotPasswordPage from './modules/authentication/pages/ForgotPasswordPage.jsx'
import LoginPage from './modules/authentication/pages/LoginPage.jsx'
import PasswordResetSuccessPage from './modules/authentication/pages/PasswordResetSuccessPage.jsx'
import RegisterPage from './modules/authentication/pages/RegisterPage.jsx'
import ResetPasswordPage from './modules/authentication/pages/ResetPasswordPage.jsx'
import VerifyEmailPage from './modules/authentication/pages/VerifyEmailPage.jsx'
import VerifyResetOTPPage from './modules/authentication/pages/VerifyResetOTPPage.jsx'
const AboutPage = lazy(() => import('./modules/landing/pages/AboutPage.jsx'))
const ContactPage = lazy(() => import('./modules/landing/pages/ContactPage.jsx'))
const IndustriesPage = lazy(() => import('./modules/landing/pages/IndustriesPage.jsx'))
const LandingPage = lazy(() => import('./modules/landing/pages/LandingPage.jsx'))
const NotFoundPage = lazy(() => import('./modules/landing/pages/NotFoundPage.jsx'))
const PricingPage = lazy(() => import('./modules/landing/pages/PricingPage.jsx'))
const ProductPage = lazy(() => import('./modules/landing/pages/ProductPage.jsx'))
import { legalDocuments } from './modules/legal/data/legalDocuments.js'
import LegalDocumentPage from './modules/legal/pages/LegalDocumentPage.jsx'
import { isDemoEnvEnabled } from './modules/interactive-demo/demoMode.js'
import { isOnboardingPreview, isPreviewHub, isSitePreview, previewRouterBase } from './modules/onboarding-preview/previewConfig.js'
import RegistrationStepper from './modules/organisation-onboarding/components/OnboardingStepper.jsx'
import { useRegistration } from './modules/organisation-onboarding/hooks/useOrganisationRegistration.js'
import OrganisationRegistrationPage from './modules/organisation-onboarding/pages/OrganisationRegistrationPage.jsx'
import OrganisationRegistrationSuccessPage from './modules/organisation-onboarding/pages/OrganisationRegistrationSuccessPage.jsx'
import OrganisationReviewPage from './modules/organisation-onboarding/pages/OrganisationReviewPage.jsx'
const CheckoutPage = lazy(() => import('./modules/payments/pages/CheckoutPage.jsx'))
const PaymentProcessingPage = lazy(() => import('./modules/payments/pages/PaymentProcessingPage.jsx'))
import OnboardingRoute from './modules/sessions/guards/OnboardingRoute.jsx'
const SessionsPage = lazy(() => import('./modules/sessions/pages/SessionsPage.jsx'))
import BillingCycleSelection from './modules/subscriptions/pages/BillingCycleSelection.jsx'
import { SubscriptionConfigurationProvider } from './modules/subscriptions/context/SubscriptionConfigurationContext.jsx'
import { useSubscriptionConfiguration } from './modules/subscriptions/hooks/useSubscriptionConfiguration.js'
import SubscriptionConfigurationPage from './modules/subscriptions/pages/SubscriptionConfigurationPage.jsx'
import ConfigurationReviewPage from './modules/subscriptions/pages/ConfigurationReviewPage.jsx'
const SubscriptionDetailsPage = lazy(() => import('./modules/subscriptions/pages/SubscriptionDetailsPage.jsx'))
import SubscriptionReviewPage from './modules/subscriptions/pages/SubscriptionReviewPage.jsx'
import SubscriptionSelectionPage from './modules/subscriptions/pages/SubscriptionSelectionPage.jsx'
import WorkspaceLoading from './modules/workspace/components/WorkspaceLoading.jsx'
import Unauthorized from './pages/Unauthorized.jsx'

const OrganisationWorkspace = lazy(() => import('./modules/workspace/index.js'))
const InteractiveDemo = lazy(() => import('./modules/interactive-demo/InteractiveDemo.jsx'))
const AdminPortal = lazy(() => import('./modules/administration/administration.routes.jsx'))
const WebPreview = import.meta.env.DEV ? lazy(() => import('./modules/onboarding-preview/WebPreview.jsx')) : null

const registrationScreens = {
  account: RegisterPage,
  verify: VerifyEmailPage,
  organisation: OrganisationRegistrationPage,
  organisationReview: OrganisationReviewPage,
  organisationSuccess: OrganisationRegistrationSuccessPage,
  plan: SubscriptionSelectionPage,
  billing: BillingCycleSelection,
  configuration: SubscriptionConfigurationPage,
  planReview: SubscriptionReviewPage,
  checkout: CheckoutPage,
}

function RegistrationEntry() {
  const { search } = useLocation()
  return <Navigate to={{ pathname: registrationPaths.account, search }} replace />
}

function organisationPageFor(page, state) {
  if (state.organisation) return page === 'organisation' ? page : 'organisationSuccess'
  if (!state.organisationDraft) return 'organisation'
  if (page === 'organisation' && !state.submittingOrganisation) return page
  return 'organisationReview'
}

function RegistrationStep({ page }) {
  const { state: auth } = useAuth()
  const { state } = useRegistration()
  const { selectedPlan, billingCycle, configurationStage } = useSubscription()
  const { active: hasApprovedConfiguration, draft, catalogueLoading, retryCatalogue } = useSubscriptionConfiguration()
  const { search } = useLocation()
  if (auth.signInSession?.accessMode === 'ADMIN_PREVIEW') {
    return <Navigate to={workspaceDirectRoute} replace />
  }
  const preferredCode = new URLSearchParams(search).get('plan') ?? draft?.planCode
  const preferredPlan = previewPlans.find(plan => plan.code === preferredCode)
  const step = registrationStepFor(page)
  let allowedStep = firstAvailableStep(state)
  if (allowedStep === 'plan' && selectedPlan) allowedStep = billingCycle ? 'checkout' : 'billing'
  const stepIndex = webRegistrationSteps.findIndex(({ id }) => id === step)
  const allowedIndex = webRegistrationSteps.findIndex(({ id }) => id === allowedStep)

  let destination = page
  if (stepIndex > allowedIndex) {
    destination = allowedStep === 'organisation' ? organisationPageFor('organisationReview', state) : allowedStep
  } else if (step === 'organisation') {
    destination = organisationPageFor(page, state)
  }
  if (destination !== page) {
    return <Navigate to={withPreferredPlan(registrationPaths[destination], preferredPlan?.code)} replace />
  }
  const subscriptionStep = ['plan', 'billing', 'configuration', 'planReview', 'checkout'].includes(page)
  if (subscriptionStep && (catalogueLoading || configurationStage && !hasApprovedConfiguration)) {
    return (
      <>
        <h1 tabIndex={-1}>Subscription pricing</h1>
        {catalogueLoading ? <Spinner className="mt-5" label="Loading subscription pricing" /> : (
          <>
            <p className="page-intro">We couldn’t load the pricing for your saved configuration. Try again to resume.</p>
            <Button className="mt-5" onClick={retryCatalogue}>Try again</Button>
          </>
        )}
      </>
    )
  }
  const Screen = page === 'organisation' && state.organisation ? OrganisationRegistrationSuccessPage :
    page === 'planReview' && hasApprovedConfiguration ? ConfigurationReviewPage : registrationScreens[page]
  /**
   * ?trial=1 starts the Enterprise trial on arrival.
   *
   * Same eligibility call and the same choosePlan the button makes, so the link
   * cannot open a trial the product would refuse; it only skips the two clicks
   * between plan selection and the trial checkout.
   */
  const autoStartTrial = page === 'plan' && new URLSearchParams(search).get('trial') === '1'
  return <Screen preferredPlan={preferredPlan} autoStartTrial={autoStartTrial} />
}

function AppRoutes() {
  const mobile = isMobileExperience()
  return (
    <Routes>
      {isOnboardingPreview && !isSitePreview ? (
        <Route path="*" element={<Navigate to={registrationPaths.account} replace />} />
      ) : <>
        {mobile ? <>
          <Route index element={<Navigate to="/welcome" replace />} />
          <Route path="/welcome" element={<WelcomeScreen />} />
          {Object.entries(legalPaths).map(([id, path]) => <Route key={id} path={path} element={<LegalDocumentPage document={legalDocuments[id]} />} />)}
          <Route path={publicPaths.unauthorized} element={<Unauthorized />} />
          <Route path="*" element={<Navigate to={publicPaths.signIn} replace />} />
        </> : <Route element={<PublicLayout />}>
          <Route index element={<LandingPage />} />
          <Route path={publicPaths.product} element={<ProductPage />} />
          <Route path={publicPaths.industries} element={<IndustriesPage />} />
          <Route path={publicPaths.features} element={<Navigate replace to={productModulesPath} />} />
          <Route path={publicPaths.pricing} element={<PricingPage />} />
          <Route path={publicPaths.about} element={<AboutPage />} />
          <Route path={publicPaths.contact} element={<ContactPage />} />
          <Route path={publicPaths.unauthorized} element={<Unauthorized />} />
          {Object.entries(legalPaths).map(([id, path]) => (
            <Route key={id} path={path} element={<LegalDocumentPage document={legalDocuments[id]} />} />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>}
        <Route element={<AuthLayout />}>
          <Route path={publicPaths.signIn} element={<LoginPage />} />
        </Route>
        <Route element={<PasswordResetLayout />}>
          <Route path={passwordResetPaths.request} element={<ForgotPasswordPage />} />
          <Route path={passwordResetPaths.verify} element={<VerifyResetOTPPage />} />
          <Route path={passwordResetPaths.reset} element={<ResetPasswordPage />} />
          <Route path={passwordResetPaths.success} element={<PasswordResetSuccessPage />} />
        </Route>
      </>}
      <Route element={<OnboardingLayout progress={<RegistrationStepper activeStep="paymentStatus" />} />}>
        <Route path={paymentStatusRoute} element={
          <OrganisationPreviewGuard><PaymentProcessingPage /></OrganisationPreviewGuard>
        } />
      </Route>
      <Route element={<OnboardingLayout progress={<RegistrationStepper activeStep="activation" />} />}>
        <Route path={activationStatusRoute} element={
          <OrganisationPreviewGuard><OnboardingStatusPage /></OrganisationPreviewGuard>
        } />
        {!isOnboardingPreview && <Route path={complimentaryActivationRoute} element={<ComplimentaryActivationPage />} />}
      </Route>
      <Route path={organisationWorkspaceRoute} element={
        <Suspense fallback={<WorkspaceLoading />}><OrganisationWorkspace /></Suspense>
      } />
      <Route path={workspaceDirectRoutes} element={
        <Suspense fallback={<WorkspaceLoading />}><OrganisationWorkspace /></Suspense>
      } />
      {!isOnboardingPreview && <Route path={renewalReturnRoute} element={<RenewalReturn />} />}
      <Route element={<OrganisationLayout />}>
        {!isOnboardingPreview && <Route path={accountPaths.sessions} element={<SessionsPage />} />}
        <Route path={accountPaths.subscription} element={<SubscriptionDetailsPage />} />
      </Route>
      <Route path="/auth/register" element={<RegistrationEntry />} />
      <Route element={<RegistrationLayout />}>
        {Object.keys(registrationScreens).map(page => (
          <Route key={page} path={registrationPaths[page]} element={<RegistrationStep page={page} />} />
        ))}
      </Route>
    </Routes>
  )
}

function RenewalReturn() {
  const { organisationId } = useParams()
  return <Navigate to={organisationDashboardPath(organisationId) + '/subscription'} replace />
}

function OrganisationPreviewGuard({ children }) {
  const { organisationId } = useParams()
  const { state: { organisation } } = useRegistration()
  if (isOnboardingPreview && organisation?.organisationId !== organisationId) {
    return <Navigate to={registrationPaths.account} replace />
  }
  return children
}

export default function App() {
  const mobile = isMobileExperience()
  
  if (import.meta.env.DEV && isPreviewHub) {
    return <Suspense fallback={null}><WebPreview hub /></Suspense>
  }

  const envDemoMode = isDemoEnvEnabled()

  return (
    <BrowserRouter basename={isOnboardingPreview ? previewRouterBase : import.meta.env.BASE_URL}>
      <MobileLifecycle />
      <Routes>
        {!mobile && <Route path={publicPaths.demo + '/*'} element={
          <Suspense fallback={
            <main className="workspace-shell grid min-h-dvh place-items-center bg-canvas text-body">
              <Spinner label="Opening the STOXA Interactive Demo" />
            </main>
          }><InteractiveDemo /></Suspense>
        } />
        }
        {!mobile && <Route path="/admin/*" element={
          <Suspense fallback={
            <main className="workspace-shell grid min-h-dvh place-items-center bg-canvas text-body">
              <Spinner label="Opening the STOXA Admin Portal" />
            </main>
          }><AdminPortal /></Suspense>
        } />
        }
        <Route path="*" element={envDemoMode ? <Navigate to={publicPaths.demo} replace /> : <LiveSite />} />
      </Routes>
    </BrowserRouter>
  )
}

function LiveSite() {
  return (
    <>
      {import.meta.env.DEV && isOnboardingPreview && <Suspense fallback={null}><WebPreview /></Suspense>}
      <AuthProvider>
        <RegistrationProvider>
          <SubscriptionProvider>
            <SubscriptionConfigurationProvider>
              <OnboardingRoute><Suspense fallback={<WorkspaceLoading />}><AppRoutes /></Suspense></OnboardingRoute>
            </SubscriptionConfigurationProvider>
          </SubscriptionProvider>
        </RegistrationProvider>
      </AuthProvider>
    </>
  )
}
