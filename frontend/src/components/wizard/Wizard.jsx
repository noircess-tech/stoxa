import { useCallback, useMemo, useState } from 'react'
import Button from '../ui/Button.jsx'
import StoxaWizard from './StoxaWizard.jsx'
import { useWizardDraft } from './useWizardDraft.js'

/**
 * Wizard step definition.
 * @typedef {Object} WizardStep
 * @property {string} id Stable step identifier
 * @property {string} label Human-readable step label
 * @property {string} [description] Short contextual description
 * @property {React.ComponentType} component Step form component (receives value, onChange, errors)
 * @property {Function} [validate] Optional validator (values) => { field: message }
 */

function stepIsValid(errors) {
  return !errors || Object.keys(errors).length === 0
}

export default function Wizard({
  wizardId,
  accountKey = '',
  steps,
  onFinish,
  onSaveDraft,
  title,
  description,
  initialData = {},
  finishLabel = 'Finish',
  continueLabel = 'Next Step',
  backLabel = 'Back',
  saveDraftLabel = 'Save Draft',
}) {
  const [stepIndex, setStepIndex] = useState(0)
  const [completedSteps, setCompletedSteps] = useState(() => new Set())
  const [maxUnlockedStep, setMaxUnlockedStep] = useState(0)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [completed, setCompleted] = useState(false)
  const [draftSaved, setDraftSaved] = useState(false)

  const { data, getStepData, setStepData, saveDraft, saving } =
    useWizardDraft(wizardId, accountKey, steps.length, initialData)

  const current = steps[stepIndex] || steps[0]
  const isFirst = stepIndex === 0
  const isLast = stepIndex >= steps.length - 1

  const recomputeCompleted = useCallback((nextData, upToCompleted) => {
    const nextCompleted = new Set()
    for (const idx of upToCompleted) {
      const stepDef = steps[idx]
      if (!stepDef) continue
      const errs = stepDef.validate ? stepDef.validate(nextData[stepDef.id] || {}) : {}
      if (stepIsValid(errs)) nextCompleted.add(idx)
    }
    return nextCompleted
  }, [steps])

  const goTo = useCallback((index) => {
    const clamped = Math.max(0, Math.min(index, steps.length - 1))
    setStepIndex(clamped)
    setErrors({})
    setSubmitError('')
  }, [steps.length])

  const back = useCallback(() => {
    if (!isFirst) goTo(stepIndex - 1)
  }, [isFirst, goTo, stepIndex])

  const validateStepAt = useCallback((index, sourceData = data) => {
    const stepDef = steps[index]
    if (!stepDef?.validate) return true
    const stepErrors = stepDef.validate(sourceData[stepDef.id] || {})
    setErrors(prev => ({ ...prev, [stepDef.id]: stepErrors || {} }))
    return stepIsValid(stepErrors)
  }, [steps, data])

  const handleStepSelect = useCallback((targetIndex) => {
    if (submitting || targetIndex === stepIndex || targetIndex > maxUnlockedStep) return
    if (targetIndex < stepIndex) {
      goTo(targetIndex)
      return
    }
    for (let idx = stepIndex; idx < targetIndex; idx++) {
      if (!validateStepAt(idx)) {
        goTo(idx)
        return
      }
    }
    goTo(targetIndex)
  }, [submitting, stepIndex, maxUnlockedStep, goTo, validateStepAt])

  const finish = useCallback(() => {
    if (!validateStepAt(stepIndex)) return
    setSubmitting(true)
    setSubmitError('')
    Promise.resolve()
      .then(() => onFinish && onFinish(data))
      .then(() => {
        setCompletedSteps(prev => new Set([...prev, stepIndex]))
        setSubmitting(false)
        setCompleted(true)
      })
      .catch((err) => {
        setSubmitting(false)
        setSubmitError(err?.message || 'Could not complete this action.')
      })
  }, [validateStepAt, stepIndex, onFinish, data])

  const continueWizard = useCallback(() => {
    if (!validateStepAt(stepIndex)) return
    if (isLast) {
      finish()
      return
    }
    const nextIndex = stepIndex + 1
    setCompletedSteps(prev => new Set([...prev, stepIndex]))
    setMaxUnlockedStep(prev => Math.max(prev, nextIndex))
    goTo(nextIndex)
  }, [validateStepAt, stepIndex, isLast, finish, goTo])

  const saveCurrentDraft = useCallback(() => {
    const next = { ...data, [current.id]: { ...(data[current.id] || {}) } }
    saveDraft(next)
    if (onSaveDraft) onSaveDraft(next)
    setDraftSaved(true)
    setTimeout(() => setDraftSaved(false), 1500)
  }, [data, current, saveDraft, onSaveDraft])

  const stepData = getStepData(current.id)

  const handleStepChange = useCallback((value) => {
    setStepData(current.id, value)
    setErrors(prev => ({ ...prev, [current.id]: {} }))
    setCompletedSteps(prev => {
      const updatedData = { ...data, [current.id]: value }
      return recomputeCompleted(updatedData, prev)
    })
  }, [current.id, setStepData, data, recomputeCompleted])

  const activeErrors = useMemo(() => errors[current.id] || {}, [errors, current.id])

  if (completed) {
    return (
      <section className="stoxa-wizard-container workspace-frame rounded-panel text-center">
        <div className="stoxa-wizard-body space-y-4 py-4">
          <div
            className="mx-auto grid size-14 place-items-center rounded-full bg-[#16a34a] text-white text-xl font-bold"
            aria-hidden="true"
          >
            ✓
          </div>
          <h2 className="text-xl font-semibold text-heading">Complete</h2>
          <p className="mx-auto max-w-md text-sm text-body">
            {description || 'Your changes have been saved.'}
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Button
              type="button"
              onClick={() => {
                setCompleted(false)
                setStepIndex(0)
                setCompletedSteps(new Set())
                setMaxUnlockedStep(0)
                setErrors({})
              }}
            >
              Start another
            </Button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <StoxaWizard
      title={title}
      description={description}
      steps={steps}
      currentStep={stepIndex}
      completedSteps={completedSteps}
      maxUnlockedStep={maxUnlockedStep}
      onStepSelect={handleStepSelect}
      onBack={!isFirst ? back : undefined}
      backLabel={backLabel}
      onNext={continueWizard}
      nextLabel={isLast ? finishLabel : continueLabel}
      final={isLast}
      busy={submitting}
      error={
        submitError ||
        (Object.keys(activeErrors).length > 0
          ? 'Please correct the highlighted fields before continuing.'
          : '')
      }
      footerAside={
        !isLast ? (
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={saveCurrentDraft} disabled={submitting}>
              {saveDraftLabel}
            </Button>
            {draftSaved && (
              <span className="text-xs font-medium text-emerald-500" aria-live="polite">
                Draft saved
              </span>
            )}
            {saving && (
              <span className="text-xs font-medium text-body" aria-live="polite">
                Saving…
              </span>
            )}
          </div>
        ) : null
      }
    >
      {current.component ? (
        <current.component value={stepData} onChange={handleStepChange} errors={activeErrors} />
      ) : (
        <div className="py-8 text-center text-body">No form configured for this step.</div>
      )}
    </StoxaWizard>
  )
}

Wizard.displayName = 'Wizard'
