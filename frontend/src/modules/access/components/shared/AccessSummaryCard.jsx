import { Link } from 'react-router-dom'
export default function AccessSummaryCard({ title, value, description, to }) {
  const Comp = to ? Link : 'div'
  return (
    <Comp to={to} className="workspace-frame rounded-panel p-5 hover:bg-panel/30">
      <p className="text-sm text-body">{title}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-heading">{value}</p>
      {description && <p className="mt-2 text-sm text-body">{description}</p>}
    </Comp>
  )
}
