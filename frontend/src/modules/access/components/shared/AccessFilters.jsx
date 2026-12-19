import AdaptiveSearch from '../../../../components/adaptive/AdaptiveSearch.jsx'
import Button from '../../../../components/ui/Button.jsx'

/**
 * Standard search + select filter bar for Access directory and table pages.
 */
export default function AccessFilters({
  query = '',
  onQueryChange,
  searchLabel = 'Search',
  filters = [],
  onReset,
  hasActiveFilters = false,
  totalCount,
  filteredCount,
  extra = null,
}) {
  const showReset =
    Boolean(onReset) &&
    (hasActiveFilters || Boolean(query.trim()) || filters.some(filter => Boolean(filter.value)))

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          {onQueryChange && (
            <div className="w-full sm:w-72">
              <AdaptiveSearch value={query} onChange={onQueryChange} label={searchLabel} />
            </div>
          )}

          {filters.map(filter => (
            <label key={filter.id} className="min-w-[10rem] flex-1 sm:flex-none">
              <span className="sr-only">{filter.label}</span>
              <select
                aria-label={filter.label}
                value={filter.value}
                onChange={event => filter.onChange(event.target.value)}
                className="min-h-11 w-full rounded-control border border-[var(--workspace-line)] bg-[var(--color-raised)] px-3 text-sm text-heading focus-visible:outline-2 focus-visible:outline-accent"
              >
                {filter.options.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          ))}

          {showReset && (
            <Button variant="ghost" onClick={onReset}>
              Clear filters
            </Button>
          )}
        </div>

        {extra && <div className="flex flex-wrap items-center gap-2">{extra}</div>}
      </div>

      {typeof totalCount === 'number' && typeof filteredCount === 'number' && (
        <p className="text-xs text-body" role="status">
          Showing {filteredCount} of {totalCount} {totalCount === 1 ? 'record' : 'records'}
        </p>
      )}
    </div>
  )
}
