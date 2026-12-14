import { useState } from 'react'
export function useAccessWizard(initialStep = 0) {
  const [step, setStep] = useState(initialStep)
  return { step, setStep, next: () => setStep(s => s + 1), back: () => setStep(s => Math.max(0, s - 1)) }
}
export default useAccessWizard
