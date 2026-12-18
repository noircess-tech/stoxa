import ErrorMessage from '../feedback/ErrorMessage.jsx'
import Button from '../ui/Button.jsx'
import StoxaStepper from './StoxaStepper.jsx'

/**
 * Unified STOXA Wizard container.
 *
 * Places every wizard element inside ONE unified container:
 * 1. Wizard header (where applicable)
 * 2. Standard STOXA step tracker
 * 3. Active step heading and description
 * 4. Form content, validation, and error feedback
 * 5. Text-only navigation controls
 */
export default function StoxaWizard({
  eyebrow,
  title,
  description,
  steps = [],
  currentStep = 0,
  completedSteps = [],
  maxUnlockedStep = currentStep,
  onStepSelect,
  stepperAriaLabel = 'Wizard progress',
  stepHeading,
  stepDescription,
  children,
  error,
  statusNotice,
  onBack,
  backLabel = 'Back',
  onCancel,
  cancelTo,
  cancelLabel = 'Cancel',
  onNext,
  nextLabel,
  submitType = 'button',
  onSubmitForm,
  canContinue = true,
  busy = false,
  busyLabel,
  final = false,
  formRef,
  footerAside = null,
  className = '',
}) {
  const active = steps[currentStep] || steps[0] || {}
  const resolvedStepHeading = stepHeading ?? active.label
  const resolvedStepDescription = stepDescription ?? active.description ?? active.intro
  const isFinal = final || currentStep >= steps.length - 1
  const resolvedNextLabel = busy
    ? (busyLabel || (isFinal ? 'Submitting…' : 'Validating…'))
    : (nextLabel || (isFinal ? 'Submit' : 'Next Step'))

  const bodyContent = (
    <>
      {(resolvedStepHeading || resolvedStepDescription) && (
        <div className="stoxa-wizard-step-header">
          {resolvedStepHeading && <h2 className="stoxa-wizard-step-title">{resolvedStepHeading}</h2>}
          {resolvedStepDescription && <p className="stoxa-wizard-step-description">{resolvedStepDescription}</p>}
        </div>
      )}

      <div className="stoxa-wizard-fields">{children}</div>

      {statusNotice}
      <ErrorMessage className="mt-4">{error}</ErrorMessage>

      <div className="stoxa-wizard-actions">
        <div className="stoxa-wizard-actions-left">
          {onBack && (
            <Button type="button" variant="outline" onClick={onBack} disabled={busy}>
              {backLabel}
            </Button>
          )}
          {(onCancel || cancelTo) && (
            <Button
              type={onCancel ? 'button' : undefined}
              to={cancelTo}
              variant="ghost"
              onClick={onCancel}
              disabled={busy}
            >
              {cancelLabel}
            </Button>
          )}
          {footerAside}
        </div>

        <div className="stoxa-wizard-actions-right">
          <Button
            type={submitType}
            onClick={submitType === 'submit' ? undefined : onNext}
            disabled={busy || !canContinue}
          >
            {resolvedNextLabel}
          </Button>
        </div>
      </div>
    </>
  )

  return (
    <section
      className={`stoxa-wizard-container workspace-frame rounded-panel ${className}`.trim()}
      aria-label={title || 'Wizard'}
    >
      {(eyebrow || title || description) && (
        <header className="stoxa-wizard-header">
          <div className="stoxa-wizard-header-copy">
            {eyebrow && <p className="stoxa-wizard-eyebrow">{eyebrow}</p>}
            {title && <h1 tabIndex={-1} className="stoxa-wizard-title">{title}</h1>}
            {description && <p className="stoxa-wizard-description">{description}</p>}
          </div>
          {steps.length > 0 && (
            <p className="stoxa-wizard-step-counter">
              Step <span className="font-semibold text-heading">{currentStep + 1}</span> of {steps.length}
            </p>
          )}
        </header>
      )}

      {steps.length > 0 && (
        <div className="stoxa-wizard-tracker">
          <StoxaStepper
            steps={steps}
            currentStep={currentStep}
            completedSteps={completedSteps}
            maxUnlockedStep={maxUnlockedStep}
            onStepSelect={onStepSelect}
            ariaLabel={stepperAriaLabel}
          />
        </div>
      )}

      {onSubmitForm ? (
        <form
          ref={formRef}
          className="stoxa-wizard-body"
          onSubmit={onSubmitForm}
          noValidate
          aria-busy={busy}
        >
          {bodyContent}
        </form>
      ) : (
        <div className="stoxa-wizard-body" aria-busy={busy}>
          {bodyContent}
        </div>
      )}
    </section>
  )
}
