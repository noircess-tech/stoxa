import { Link } from 'react-router-dom'

export default function Breadcrumbs({ items }) {
  if (!items.length) return null

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-2 text-sm">
        {items.map(({ label, to }, index) => (
          <li key={to ?? label} className="flex items-center gap-2">
            {index > 0 && <span aria-hidden="true" className="text-accent">/</span>}
            {index === items.length - 1 ? (
              <span aria-current="page" className="font-semibold text-heading">{label}</span>
            ) : (
              <Link to={to} className="underline underline-offset-4">{label}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
