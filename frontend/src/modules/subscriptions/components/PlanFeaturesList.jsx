export default function PlanFeaturesList({ modules }) {
  return <span className="plan-modules block">{modules.join(', ')}</span>
}
