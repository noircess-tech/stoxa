import { ChevronRight } from 'lucide-react'
import { Fragment } from 'react'
import { Link } from 'react-router-dom'

/**
 * Breadcrumb trail for Access module pages.
 */
export default function AccessBreadcrumbs({ items = [] }) {
  if (!Array.isArray(items) || items.length === 0) return null

  return (
    <nav aria-label="Breadcrumb" className="text-xs sm:text-sm text-body">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, index) => {
          const isLast = index === items.length - 1
          return (
            <Fragment key={`${item.label}-${index}`}>
              {index > 0 && (
                <ChevronRight
                  size={14}
                  strokeWidth={1.75}
                  className="shrink-0 text-body/50"
                  aria-hidden="true"
                />
              )}
              <li>
                {isLast || !item.to ? (
                  <span
                    aria-current={isLast ? 'page' : undefined}
                    className={isLast ? 'font-medium text-heading' : 'text-body'}
                  >
                    {item.label}
                  </span>
                ) : (
                  <Link
                    to={item.to}
                    className="rounded-xs text-body transition-colors hover:text-heading focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
