import { matchPath, useLocation } from 'react-router-dom'
import StepIndicator from '../../../components/navigation/StepIndicator.jsx'
import StepProgressBar from '../../../components/navigation/StepProgressBar.jsx'
import {
  activationStatusRoute, complimentaryActivationRoute, expandedRegistrationSteps, paymentStatusPath, registrationPaths, webRegistrationSteps, withPreferredPlan,
} from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { useSubscriptionConfiguration } from '../../subscriptions/hooks/useSubscriptionConfiguration.js'

export default function RegistrationStepper({ activeStep }) {
  const { pathname, search } = useLocation()
  const { state: { csrfToken } } = useAuth()
  const { active } = useSubscriptionConfiguration()
  const complimentary = matchPath(complimentaryActivationRoute, pathname)
  const steps = complimentary ? webRegistrationSteps.filter(step => ['account', 'verify', 'organisation', 'activation'].includes(step.id)) :
    active ? expandedRegistrationSteps : webRegistrationSteps
  const currentIndex = Math.max(0, steps.findIndex(step => step.id === activeStep))
  const preferredPlan = new URLSearchParams(search).get('plan')
  const activation = matchPath(activationStatusRoute, pathname)

  function destination(step, complete) {
    if (!complete) return undefined
    if (step === 'paymentStatus') {
      return activation ? paymentStatusPath(activation.params.organisationId, activation.params.paymentId) : undefined
    }
    const path = registrationPaths[step]
    return path ? withPreferredPlan(path, preferredPlan) : undefined
  }

  return (
    <nav className="registration-progress public-glass" data-expanded={active && !complimentary} aria-label="Registration progress">
      {active && !complimentary && <p className="mx-2 mb-2 text-xs font-semibold text-heading" role="status">
        Stage {currentIndex + 1} of {steps.length} · {steps[currentIndex].label}
      </p>}
      <ol>
        {steps.map((step, index) => {
          const complete = index < currentIndex
          const registrationReview = complete && csrfToken && ['account', 'verify'].includes(step.id)
          return <StepIndicator key={step.id} label={step.label} number={index + 1}
            current={index === currentIndex} complete={complete} to={destination(step.id, complete)}
            state={registrationReview ? { registrationReview: true } : undefined} />
        })}
      </ol>
      <div className="mx-2 my-2">
        <StepProgressBar current={currentIndex + 1} total={steps.length} label="Registration progress" />
      </div>
    </nav>
  )
}
