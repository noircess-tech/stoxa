import { useId } from 'react'
import Button from '../../../../components/ui/Button.jsx'

/**
 * Unified single Overview / Statistics card shared across Access pages.
 * Keeps all metrics inside one workspace-frame panel without separate metric cards.
 */
export default function AccessOverviewCard({
  title = 'Overview',
  metrics = [],
  loading = false,
  loadingLabel = 'Loading metrics…',
  error = '',
  onRetry = null,
  action = null,
}) {
  const headingId = useId()
  if (!Array.isArray(metrics) || metrics.length === 0) return null

  const colClass =
    metrics.length <= 3
      ? 'sm:grid-cols-3'
      : metrics.length === 4
        ? 'sm:grid-cols-2 lg:grid-cols-4'
        : 'sm:grid-cols-3 lg:grid-cols-6'

  return (
    <section
      aria-labelledby={headingId}
      className="workspace-frame rounded-panel p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={headingId} className="text-lg font-semibold tracking-tight text-heading">
          {title}
        </h2>
        <div className="flex items-center gap-3">
          {loading && (
            <span className="text-xs text-body" role="status">
              {loadingLabel}
            </span>
          )}
          {action}
        </div>
      </div>

      <dl
        className={`mt-4 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[var(--workspace-divider)] pt-4 ${colClass}`}
      >
        {metrics.map(metric => (
          <div key={metric.label} className="min-w-0">
            <dt className="text-xs font-medium text-body">{metric.label}</dt>
            <dd className="mt-1.5 text-2xl font-semibold tracking-tight text-heading tabular-nums">
              {metric.value}
            </dd>
          </div>
        ))}
      </dl>

      {error && !loading && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--workspace-divider)] pt-4 text-sm text-body">
          <span>{error}</span>
          {onRetry && (
            <Button variant="outline" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      )}
    </section>
  )
}
