import { useId } from 'react'

/**
 * Unified main content section card for Access module pages.
 * Pairs optional title/description/actions header with standardized body padding.
 */
export default function AccessSectionCard({
  title,
  description,
  actions = null,
  footer = null,
  children,
  className = '',
}) {
  const headingId = useId()
  const hasHeader = Boolean(title || description || actions)

  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={`workspace-frame rounded-panel p-5 sm:p-6 space-y-5 ${className}`.trim()}
    >
      {hasHeader && (
        <div className="flex flex-col gap-3 border-b border-[var(--workspace-divider)] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            {title && (
              <h2 id={headingId} className="text-base font-semibold tracking-tight text-heading">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-1 text-sm text-body">{description}</p>
            )}
          </div>
          {actions && (
            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
              {actions}
            </div>
          )}
        </div>
      )}

      <div className="space-y-4">{children}</div>

      {footer && (
        <div className="border-t border-[var(--workspace-divider)] pt-4">
          {footer}
        </div>
      )}
    </section>
  )
}
