import { Link } from 'react-router-dom'

export default function StepIndicator({ label, number, current, complete, to, state }) {
  const content = (
    <>
      <span className="step-number" aria-hidden="true">{complete ? '✓' : number}</span>
      <span>{label}{complete && <span className="sr-only"> (completed)</span>}</span>
    </>
  )

  return (
    <li aria-current={current ? 'step' : undefined} data-complete={complete}>
      {to ? <Link className="registration-step-content registration-step-link" to={to} state={state}>{content}</Link> :
        <span className="registration-step-content">{content}</span>}
    </li>
  )
}
