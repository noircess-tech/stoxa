import { matchPath, useLocation } from 'react-router-dom'
import StepIndicator from '../../../components/navigation/StepIndicator.jsx'
import StepProgressBar from '../../../components/navigation/StepProgressBar.jsx'
import {
  activationStatusRoute, complimentaryActivationRoute, paymentStatusPath, registrationPaths, webRegistrationSteps, withPreferredPlan,
} from '../../../constants/routePaths.js'
import { isMobileExperience } from '../../../mobile/platform.js'
import { useAuth } from '../../../context/AuthContext.jsx'

export default function RegistrationStepper({ activeStep }) {
  const { pathname, search } = useLocation()
  const { state: { csrfToken } } = useAuth()
  const complimentary = matchPath(complimentaryActivationRoute, pathname)
  const steps = complimentary ? webRegistrationSteps.filter(step => ['account', 'verify', 'organisation', 'activation'].includes(step.id)) :
    webRegistrationSteps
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

  if (isMobileExperience()) return <nav className="stoxa-mobile-stepper" aria-label="Registration progress">
    <div className="stoxa-mobile-stepper-heading"><span>Step {currentIndex+1} of {steps.length}</span><strong>{steps[currentIndex].label}</strong></div>
    <StepProgressBar current={currentIndex+1} total={steps.length} label="Registration progress"/>
    {currentIndex>0&&<details className="stoxa-mobile-stepper-details">
      <summary>Review previous steps</summary>
      <ol>{steps.slice(0,currentIndex).map((step,index)=>{
        const to=destination(step.id,true)
        const review=csrfToken&&['account','verify'].includes(step.id)
        return <StepIndicator key={step.id} label={step.label} number={index+1} complete to={to} state={review?{registrationReview:true}:undefined}/>
      })}</ol>
    </details>}
  </nav>
  return (
    <nav className="registration-progress stoxa-original-theme public-glass" data-expanded={!complimentary} aria-label="Registration progress">
      {!complimentary && <p className="mx-2 mb-2 text-xs font-semibold text-heading min-[761px]:hidden">
        {steps[currentIndex].label}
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
