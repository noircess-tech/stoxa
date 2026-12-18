import { Check } from 'lucide-react'

/**
 * Standard STOXA step tracker.
 *
 * Visual states:
 * - Completed: green circle, white checkmark, green connecting progress line.
 * - Active: solid black circle, white step number, clearly emphasised label.
 * - Upcoming: light grey circle, dark step number, muted label, grey connector.
 */
export default function StoxaStepper({
  steps = [],
  currentStep = 0,
  completedSteps = [],
  maxUnlockedStep = currentStep,
  onStepSelect,
  ariaLabel = 'Wizard progress',
}) {
  const completedSet = completedSteps instanceof Set ? completedSteps : new Set(completedSteps)

  return (
    <nav className="stoxa-stepper" aria-label={ariaLabel}>
      {/* Mobile compact summary header + accessible step pills */}
      <div className="stoxa-stepper-mobile">
        <div className="stoxa-stepper-mobile-meta">
          <span className="stoxa-stepper-count">
            Step {currentStep + 1} of {steps.length}
          </span>
          <strong className="stoxa-stepper-current-name">
            {steps[currentStep]?.label || ''}
          </strong>
        </div>
        <ol className="stoxa-stepper-mobile-track">
          {steps.map((item, index) => {
            const isCurrent = index === currentStep
            const isComplete = !isCurrent && completedSet.has(index)
            const state = isCurrent ? 'current' : isComplete ? 'complete' : 'upcoming'
            const canSelect = Boolean(onStepSelect) && !isCurrent && (isComplete || index <= maxUnlockedStep)
            const circle = (
              <span className="stoxa-stepper-circle" aria-hidden="true">
                {isComplete ? <Check size={14} strokeWidth={2.75} /> : index + 1}
              </span>
            )

            return (
              <li
                key={item.id || item.label || index}
                className="stoxa-stepper-mobile-item"
                data-state={state}
                data-complete={isComplete ? 'true' : undefined}
                aria-current={isCurrent ? 'step' : undefined}
              >
                {canSelect ? (
                  <button
                    type="button"
                    className="stoxa-stepper-mobile-btn"
                    onClick={() => onStepSelect(index)}
                    aria-label={`${item.label}${isComplete ? ' (completed)' : ''}`}
                    title={item.label}
                  >
                    {circle}
                  </button>
                ) : (
                  <span
                    className="stoxa-stepper-mobile-static"
                    aria-label={`${item.label}${isComplete ? ' (completed)' : ''}`}
                    title={item.label}
                  >
                    {circle}
                  </span>
                )}
              </li>
            )
          })}
        </ol>
      </div>

      {/* Desktop & tablet horizontal step tracker with connectors */}
      <ol className="stoxa-stepper-list">
        {steps.map((item, index) => {
          const isCurrent = index === currentStep
          const isComplete = !isCurrent && completedSet.has(index)
          const state = isCurrent ? 'current' : isComplete ? 'complete' : 'upcoming'
          const canSelect = Boolean(onStepSelect) && !isCurrent && (isComplete || index <= maxUnlockedStep)
          const isLast = index === steps.length - 1
          const connectorComplete = completedSet.has(index) && (index < currentStep || completedSet.has(index + 1))

          const inner = (
            <>
              <span className="stoxa-stepper-circle" aria-hidden="true">
                {isComplete ? <Check size={14} strokeWidth={2.75} /> : index + 1}
              </span>
              <span className="stoxa-stepper-label">
                {item.label}
                {isComplete && <span className="sr-only"> (completed)</span>}
              </span>
            </>
          )

          return (
            <li
              key={item.id || item.label || index}
              className="stoxa-stepper-item"
              data-state={state}
              data-complete={isComplete ? 'true' : undefined}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <div className="stoxa-stepper-node">
                {canSelect ? (
                  <button
                    type="button"
                    className="stoxa-stepper-trigger"
                    onClick={() => onStepSelect(index)}
                  >
                    {inner}
                  </button>
                ) : (
                  <div className="stoxa-stepper-static">{inner}</div>
                )}
              </div>
              {!isLast && (
                <span
                  className="stoxa-stepper-connector"
                  data-complete={connectorComplete ? 'true' : undefined}
                  aria-hidden="true"
                />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
