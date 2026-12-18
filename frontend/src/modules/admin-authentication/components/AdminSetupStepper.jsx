import StoxaStepper from '../../../components/wizard/StoxaStepper.jsx'

const ADMIN_SETUP_STEPS = [
  { id: 'verify', label: 'Verify invitation' },
  { id: 'account', label: 'Create account' },
]

export default function AdminSetupStepper({ step = 1 }) {
  const currentIndex = Math.max(0, Math.min(step - 1, ADMIN_SETUP_STEPS.length - 1))
  const completedSteps = currentIndex > 0 ? [0] : []

  return (
    <div className="mb-6">
      <StoxaStepper
        steps={ADMIN_SETUP_STEPS}
        currentStep={currentIndex}
        completedSteps={completedSteps}
        maxUnlockedStep={currentIndex}
        ariaLabel="Administrator setup progress"
      />
    </div>
  )
}
