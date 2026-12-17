import { Link } from 'react-router-dom'

export default function StepIndicator({ label, number, current, complete, to, state, onSelect }) {
  const mark = complete ? '✓' : number

  if (onSelect) {
    return (
      <li aria-current={current ? 'step' : undefined} data-complete={complete}>
        <button
          type="button"
          className="step-trigger"
          onClick={onSelect}
          aria-label={complete ? `${label} (completed)` : label}
        >
          <span className="step-number" aria-hidden="true">{mark}</span>
          <span className="step-label">{label}</span>
        </button>
      </li>
    )
  }

  return (
    <li aria-current={current ? 'step' : undefined} data-complete={complete}>
      {to ? (
        <Link className="step-number" to={to} state={state} aria-label={label + ' (completed)'}>{mark}</Link>
      ) : <span className="step-number" aria-hidden="true">{mark}</span>}
      <span className="step-label" aria-hidden={to ? true : undefined}>
        {label}{complete && !to && <span className="sr-only"> (completed)</span>}
      </span>
    </li>
  )
}
