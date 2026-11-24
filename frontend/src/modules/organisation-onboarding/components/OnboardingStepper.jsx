import { registrationSteps } from '../../../../../shared/onboarding/registration.mjs'

export default function RegistrationStepper({ activeStep }) {
  const currentIndex = registrationSteps.findIndex(step => step.id === activeStep)

  return (
    <nav className="registration-progress public-glass" aria-label="Registration progress">
      <ol>
        {registrationSteps.map((step, index) => (
          <li key={step.id} aria-current={index === currentIndex ? 'step' : undefined}
            data-complete={index < currentIndex}>
            <span className="step-number" aria-hidden="true">{index < currentIndex ? '✓' : index + 1}</span>
            <span>{step.label}</span>
          </li>
        ))}
      </ol>
    </nav>
  )
}
