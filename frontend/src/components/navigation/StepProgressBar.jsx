import AnimatedProgress from '../animations/AnimatedProgress.jsx'

export default function StepProgressBar({ current, total, label = 'Onboarding progress' }) {
  if (total < 1 || current < 0) return null
  const step = Math.min(current, total)

  return <AnimatedProgress label={label} value={step} max={total} valueText={`Step ${step} of ${total}`} />
}
