import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, AlertCircle, Loader2, Archive } from 'lucide-react'
import Button from '../ui/Button.jsx'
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

const DESKTOP = '(min-width: 64rem)'

function subscribe(notify) {
  const query = window.matchMedia(DESKTOP)
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}
function isDesktop() {
  return window.matchMedia(DESKTOP).matches
}

function useDesktop() {
  const [desktop, setDesktop] = useState(isDesktop())
  useEffect(() => {
    const unsub = subscribe(() => setDesktop(isDesktop()))
    return unsub
  }, [])
  return desktop
}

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
  continueLabel = 'Continue',
  backLabel = 'Back',
  saveDraftLabel = 'Save Draft',
}) {
  const desktop = useDesktop()
  const [stepIndex, setStepIndex] = useState(0)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [draftSaved, setDraftSaved] = useState(false)

  const { data, getStepData, setStepData, saveDraft, saving } =
    useWizardDraft(wizardId, accountKey, steps.length, initialData)

  const current = steps[stepIndex] || steps[0]
  const isFirst = stepIndex === 0
  const isLast = stepIndex >= steps.length - 1
  const progress = steps.length ? Math.round(((stepIndex + 1) / steps.length) * 100) : 0

  const goTo = useCallback((index) => {
    index = Math.max(0, Math.min(index, steps.length - 1))
    setStepIndex(index)
    setErrors({})
  }, [steps.length])

  const back = useCallback(() => {
    if (!isFirst) goTo(stepIndex - 1)
  }, [isFirst, goTo, stepIndex])

  const validateCurrent = useCallback(() => {
    if (!current?.validate) return true
    const next = current.validate(getStepData(current.id))
    setErrors(next || {})
    return stepIsValid(next)
  }, [current, getStepData])

  const finish = useCallback(() => {
    if (!validateCurrent()) return
    setSubmitting(true)
    Promise.resolve()
      .then(() => onFinish && onFinish(data))
      .then(() => {
        setSubmitting(false)
        setCompleted(true)
      })
      .catch(() => {
        setSubmitting(false)
      })
  }, [validateCurrent, onFinish, data])

  const continueWizard = useCallback(() => {
    if (!validateCurrent()) return
    if (isLast) {
      finish()
      return
    }
    goTo(stepIndex + 1)
  }, [validateCurrent, isLast, goTo, stepIndex, finish])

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
  }, [current.id, setStepData])

  if (completed) {
    return (
      <div className="workspace-frame rounded-panel p-6 sm:p-8 text-center">
        <div className="inline-flex size-20 shrink-0 place-items-center rounded-full bg-accent/10 text-accent mb-4 mx-auto" aria-hidden="true">
          <CheckCircle2 size={32} strokeWidth={2} />
        </div>
        <h2 className="text-xl font-semibold text-heading mb-2">Complete</h2>
        <p className="text-sm text-body max-w-md mx-auto">{description || 'Your changes have been saved.'}</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button type="button" onClick={() => { setCompleted(false); setStepIndex(0); setErrors({}) }}>
            Start another
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="wizard-root space-y-0" role="dialog" aria-modal="true" aria-label={title || 'Wizard'}>
      {/* Desktop header: progress + title */}
      {desktop && (
        <header className="wizard-header space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-body/80">{title || 'Wizard'}</p>
              {description && <p className="mt-1 max-w-2xl text-sm text-body">{description}</p>}
            </div>
            <p className="text-sm text-body font-medium">
              Step <span className="text-heading font-bold">{stepIndex + 1}</span> of {steps.length}
            </p>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
            <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>
        </header>
      )}

      <div className="wizard-body">
        {desktop ? (
          <div className="grid gap-6 xl:grid-cols-[20rem_minmax(0,1fr)]">
            {/* Step navigation rail */}
            <nav aria-label="Wizard steps" className="workspace-frame rounded-panel p-4 sticky top-4">
              <ol className="grid gap-2.5">
                {steps.map((item, index) => {
                  const state = index === stepIndex ? 'current' : index < stepIndex ? 'complete' : 'upcoming'
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => (index <= stepIndex ? goTo(index) : undefined)}
                        disabled={index > stepIndex}
                        aria-current={state === 'current' ? 'step' : undefined}
                        className={`flex w-full items-start gap-3 rounded-control px-4 py-3.5 text-left transition-colors ${
                          state === 'current'
                            ? 'bg-panel text-heading border border-accent/50'
                            : state === 'complete'
                            ? 'text-heading hover:bg-panel/50'
                            : 'text-body/60 hover:text-heading hover:bg-panel/40'
                        }`}
                      >
                        <span className={`mt-0.5 shrink-0 grid size-8 place-items-center rounded-full border text-xs font-semibold transition-colors ${
                          state === 'complete'
                            ? 'border-accent bg-accent text-on-accent'
                            : state === 'current'
                            ? 'border-accent bg-accent text-on-accent'
                            : 'border-accent/20 bg-transparent'
                        }`} aria-hidden="true">
                          {state === 'complete' ? <CheckCircle2 size={13} strokeWidth={2.2} /> : index + 1}
                        </span>
                        <div className="min-w-0">
                          <span className="block text-sm font-medium">{item.label}</span>
                          {item.description && <span className="mt-0.5 block text-xs text-body/80">{item.description}</span>}
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ol>
              <div className="mt-4 pt-4 border-t border-accent/10 text-xs text-body/70 leading-relaxed">
                {current.description && <span>{current.description}</span>}
              </div>
            </nav>

            {/* Form workspace */}
            <section className="workspace-frame rounded-panel p-5 sm:p-6 min-w-0 flex flex-col">
              <div className="mb-4 border-b border-accent/10 pb-4">
                <h2 className="text-lg font-semibold text-heading">{current.label}</h2>
                {current.description && <p className="mt-1 text-sm text-body">{current.description}</p>}
              </div>
              <div className="min-w-0 flex-1 overflow-hidden">
                {current.component ? (
                  <current.component value={stepData} onChange={handleStepChange} errors={errors[current.id] || {}} />
                ) : (
                  <div className="py-8 text-center text-body">No form configured for this step.</div>
                )}
              </div>
              {Object.keys(errors[current.id] || {}).length > 0 && (
                <div className="mt-4 p-3 rounded-control bg-red-500/8 border border-red-500/20 text-red-500/90 text-sm">
                  <AlertCircle size={14} className="mr-2 shrink-0" aria-hidden="true" />
                  Please correct the highlighted fields before continuing.
                </div>
              )}
            </section>
          </div>
        ) : (
          // Mobile: compact progress + full-width single-column form
          <>
            <header className="wizard-header-mobile space-y-3 px-4 sm:px-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-body/80">{title || 'Wizard'}</p>
                  <h2 className="text-base font-semibold text-heading">{current.label}</h2>
                </div>
                <p className="text-sm text-body font-medium">{stepIndex + 1} of {steps.length}</p>
              </div>
              {description && <p className="mt-1 text-sm text-body">{description}</p>}
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${progress}%` }} />
              </div>
            </header>
            <section className="workspace-frame rounded-panel p-4 sm:p-5 flex-1 min-w-0 overflow-y-auto">
              <div className="min-w-0">
                {current.component ? (
                  <current.component value={stepData} onChange={handleStepChange} errors={errors[current.id] || {}} />
                ) : (
                  <div className="py-10 text-center text-body">No form configured for this step.</div>
                )}
              </div>
              {Object.keys(errors[current.id] || {}).length > 0 && (
                <div className="mt-3 p-3 rounded-control bg-red-500/8 border border-red-500/20 text-red-500/90 text-sm">
                  <AlertCircle size={14} className="mr-2 shrink-0" aria-hidden="true" />
                  Please correct the highlighted fields before continuing.
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* Persistent navigation controls */}
      <footer className="wizard-footer">
        <div className="workspace-frame rounded-panel p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 md:flex-nowrap md:justify-between md:gap-4">
            <div className="flex items-center gap-2 text-xs text-body/70">
              {draftSaved && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400" aria-live="polite">
                  <Archive size={12} strokeWidth={1.8} aria-hidden="true" /> Draft saved
                </span>
              )}
              {saving && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent" aria-live="polite">
                  <Loader2 size={12} strokeWidth={1.8} className="animate-spin" aria-hidden="true" /> Saving…
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto justify-end md:justify-start">
              {!isFirst && (
                <Button type="button" variant="outline" onClick={back} disabled={submitting}>
                  {backLabel}
                </Button>
              )}
              {isLast ? (
                <Button type="button" onClick={finish} disabled={submitting || !validateCurrent()} busy={submitting}>
                  {finishLabel}
                </Button>
              ) : (
                <>
                  <Button type="button" variant="outline" onClick={saveCurrentDraft} disabled={submitting}>
                    {saveDraftLabel}
                  </Button>
                  <Button type="button" onClick={continueWizard} disabled={submitting || !validateCurrent()} busy={submitting}>
                    {continueLabel}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

Wizard.displayName = 'Wizard'
