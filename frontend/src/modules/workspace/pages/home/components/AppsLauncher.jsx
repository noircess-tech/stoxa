import { AnimatePresence, m, useReducedMotion } from 'framer-motion'
import { Search, SlidersHorizontal } from 'lucide-react'
import { useCallback, useId, useState } from 'react'
import Button from '../../../../../components/ui/Button.jsx'
import ApplicationGrid from '../../../components/applications/ApplicationGrid.jsx'
import WorkspaceEmptyState from '../../../components/WorkspaceEmptyState.jsx'
import { usePersonalisation } from '../../../features/personalisation/usePersonalisation.js'

const filters = [['all', 'All'], ['system', 'System'], ['business', 'Business']]

export default function AppsLauncher({ applications }) {
  const id = useId()
  const { preferences } = usePersonalisation()
  const reduced = useReducedMotion() || preferences.reduceMotion
  const [searchOpen, setSearchOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const focusSearch = useCallback(input => input?.focus(), [])
  const text = query.trim().toLowerCase()
  const results = applications.filter(app => (filter === 'all' || filter === app.type) && app.name.toLowerCase().includes(text))
  const transition = { duration: reduced ? 0 : 0.18, ease: 'easeOut' }

  return (
    <section aria-labelledby={id + '-apps'} className="space-y-4 border-t border-(--workspace-divider) pt-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={id + '-apps'} className="workspace-section-title">Apps</h2>
        <div className="relative flex gap-2" onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFilterOpen(false)
        }}>
          <Button variant="outline" className="size-11 p-0!" aria-label="Search apps"
            aria-expanded={searchOpen} aria-controls={id + '-search'} onClick={() => {
              setSearchOpen(value => !value)
              if (searchOpen) setQuery('')
            }}>
            <Search size={19} strokeWidth={1.5} aria-hidden="true" />
          </Button>
          <Button variant="outline" className="size-11 p-0!" aria-label="Filter apps"
            aria-expanded={filterOpen} aria-controls={id + '-filters'} onClick={() => setFilterOpen(value => !value)}>
            <SlidersHorizontal size={19} strokeWidth={1.5} aria-hidden="true" />
          </Button>
          <AnimatePresence>
            {filterOpen && (
              <m.fieldset id={id + '-filters'} initial={reduced ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={transition}
                onKeyDown={event => {
                  if (event.key === 'Escape') {
                    setFilterOpen(false)
                    event.currentTarget.parentElement.querySelector('[aria-label="Filter apps"]')?.focus()
                  }
                }}
                className="workspace-dialog absolute top-full right-0 z-20 mt-2 min-w-36 rounded-card border p-2">
                <legend className="sr-only">Filter apps by type</legend>
                {filters.map(([value, label]) => (
                  <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-2 text-sm hover:bg-panel">
                    <input type="radio" name={id + '-filter'} value={value} checked={filter === value}
                      onChange={() => setFilter(value)} className="accent-accent" />
                    {label}
                  </label>
                ))}
              </m.fieldset>
            )}
          </AnimatePresence>
        </div>
      </header>
      <AnimatePresence>
        {searchOpen && (
          <m.div id={id + '-search'} initial={reduced ? false : { opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }} transition={transition}
            className="workspace-frame flex max-w-lg items-center gap-3 rounded-control px-3">
            <Search size={17} strokeWidth={1.5} aria-hidden="true" />
            <input ref={focusSearch} type="search" aria-label="Search your apps" value={query}
              placeholder="Find an app" onChange={event => setQuery(event.target.value)}
              className="min-h-11 w-full min-w-0 bg-transparent text-sm text-heading focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent" />
          </m.div>
        )}
      </AnimatePresence>
      <p role="status" className="sr-only">{results.length} apps found</p>
      {results.length > 0 ? <ApplicationGrid applications={results} menuId="homeLauncher" /> : (
        <WorkspaceEmptyState icon="search" title="No matching apps" description="Try another search or choose a different filter." />
      )}
    </section>
  )
}
