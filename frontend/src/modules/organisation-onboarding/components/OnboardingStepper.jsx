import StepIndicator from '../../../components/navigation/StepIndicator.jsx'
import StepProgressBar from '../../../components/navigation/StepProgressBar.jsx'
import { webRegistrationSteps } from '../../../constants/routePaths.js'

export default function RegistrationStepper({ activeStep }) {
  const currentIndex = webRegistrationSteps.findIndex(step => step.id === activeStep)

  return (
    <nav className="registration-progress public-glass" aria-label="Registration progress">
      <ol>
        {webRegistrationSteps.map((step, index) => (
          <StepIndicator key={step.id} label={step.label} number={index + 1}
            current={index === currentIndex} complete={index < currentIndex} />
        ))}
      </ol>
      <div className="mx-2 my-2">
        <StepProgressBar current={currentIndex + 1} total={webRegistrationSteps.length} label="Registration progress" />
      </div>
    </nav>
  )
}
