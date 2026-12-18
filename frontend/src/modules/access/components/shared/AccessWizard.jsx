import { useEffect, useRef, useState } from 'react'
import StoxaWizard from '../../../../components/wizard/StoxaWizard.jsx'
import AccessBreadcrumbs from '../layout/AccessBreadcrumbs.jsx'

export default function AccessWizard({
  breadcrumbs = null,
  eyebrow = 'Access',
  title,
  description,
  steps = [],
  step = 0,
  onStepChange,
  children,
  onBack,
  backLabel = 'Back',
  onCancel,
  cancelTo,
  cancelLabel = 'Cancel',
  canContinue = true,
  onContinue,
  continueLabel = 'Next Step',
  busy = false,
  final = false,
  validateStep,
}) {
  const [completedSteps, setCompletedSteps] = useState(() => new Set())
  const [maxUnlockedStep, setMaxUnlockedStep] = useState(step)
  const prevStepRef = useRef(step)

  useEffect(() => {
    const prev = prevStepRef.current
    if (step > prev) {
      setCompletedSteps(current => {
        const next = new Set(current)
        for (let idx = prev; idx < step; idx++) {
          next.add(idx)
        }
        return next
      })
      setMaxUnlockedStep(current => Math.max(current, step))
    }
    prevStepRef.current = step
  }, [step])

  const effectiveCompleted = new Set(completedSteps)
  if (validateStep) {
    for (const idx of effectiveCompleted) {
      if (!validateStep(idx)) effectiveCompleted.delete(idx)
    }
  }

  function handleStepSelect(targetIndex) {
    if (busy || targetIndex === step || targetIndex > maxUnlockedStep) return
    if (targetIndex < step) {
      onStepChange?.(targetIndex)
      return
    }
    if (validateStep) {
      for (let idx = step; idx < targetIndex; idx++) {
        if (!validateStep(idx)) {
          onStepChange?.(idx)
          return
        }
      }
    }
    onStepChange?.(targetIndex)
  }

  return (
    <div className="space-y-4">
      {Array.isArray(breadcrumbs) && breadcrumbs.length > 0 && (
        <AccessBreadcrumbs items={breadcrumbs} />
      )}
      <StoxaWizard
        eyebrow={eyebrow}
        title={title}
        description={description}
        steps={steps}
        currentStep={step}
        completedSteps={effectiveCompleted}
        maxUnlockedStep={maxUnlockedStep}
        onStepSelect={onStepChange ? handleStepSelect : undefined}
        onBack={onBack}
        backLabel={backLabel}
        onCancel={onCancel}
        cancelTo={cancelTo}
        cancelLabel={cancelLabel}
        canContinue={canContinue}
        onNext={onContinue}
        nextLabel={continueLabel}
        busy={busy}
        final={final}
      >
        {children}
      </StoxaWizard>
    </div>
  )
}
