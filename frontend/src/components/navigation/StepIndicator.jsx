export default function StepIndicator({ label, number, current, complete }) {
  return (
    <li aria-current={current ? 'step' : undefined} data-complete={complete}>
      <span className="step-number" aria-hidden="true">{complete ? '✓' : number}</span>
      <span>{label}{complete && <span className="sr-only"> (completed)</span>}</span>
    </li>
  )
}
