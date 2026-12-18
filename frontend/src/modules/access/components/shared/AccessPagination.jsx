import Button from '../../../../components/ui/Button.jsx'

const DEFAULT_PAGE_SIZES = [10, 25, 50]

/**
 * Consistent pagination bar for Access tables and directories.
 */
export default function AccessPagination({
  page = 1,
  pageSize = 10,
  totalItems = 0,
  totalPages = 1,
  onPageChange,
  onPageSizeChange,
  pageSizes = DEFAULT_PAGE_SIZES,
}) {
  if (totalItems === 0) return null
  if (totalPages <= 1 && totalItems <= pageSizes[0]) return null

  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, totalItems)

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--workspace-divider)] pt-4 text-sm"
    >
      <p className="text-xs text-body sm:text-sm">
        Showing <span className="font-medium text-heading">{start}</span>–
        <span className="font-medium text-heading">{end}</span> of{' '}
        <span className="font-medium text-heading">{totalItems}</span>
      </p>

      <div className="flex flex-wrap items-center gap-3">
        {onPageSizeChange && (
          <label className="inline-flex items-center gap-2 text-xs text-body">
            <span>Rows</span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={event => onPageSizeChange(Number(event.target.value))}
              className="min-h-9 rounded-control border border-[var(--workspace-line)] bg-[var(--color-raised)] px-2 text-xs text-heading focus-visible:outline-2 focus-visible:outline-accent"
            >
              {pageSizes.map(size => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </Button>
          <span className="px-1 text-xs font-medium text-body tabular-nums">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </nav>
  )
}
