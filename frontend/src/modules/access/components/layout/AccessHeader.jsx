import AccessBreadcrumbs from './AccessBreadcrumbs.jsx'

/**
 * Unified page header for Access module views, pairing breadcrumbs,
 * title/description hierarchy, and responsive primary action controls.
 */
export default function AccessHeader({
  title,
  description,
  action = null,
  breadcrumbs = null,
  eyebrow = 'Access',
  badge = null,
}) {
  return (
    <header className="space-y-3">
      {Array.isArray(breadcrumbs) && breadcrumbs.length > 0 ? (
        <AccessBreadcrumbs items={breadcrumbs} />
      ) : (
        eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-body/80">
            {eyebrow}
          </p>
        )
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-heading sm:text-3xl">
              {title}
            </h1>
            {badge}
          </div>
          {description && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-body">{description}</p>
          )}
        </div>
        {action && (
          <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
            {action}
          </div>
        )}
      </div>
    </header>
  )
}
