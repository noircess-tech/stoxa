import { useState } from 'react'
import { isOnboardingPreview } from '../../../../onboarding-preview/previewConfig.js'
import ApplicationGrid from '../../../components/applications/ApplicationGrid.jsx'
import WorkspaceEmptyState from '../../../components/WorkspaceEmptyState.jsx'
import WorkspaceIcon from '../../../components/WorkspaceIcon.jsx'
import { useApplicationAccess } from '../../../hooks/useApplicationAccess.js'
import { availability } from '../../../utils/applicationAccess.js'

const filters = [
  { id: 'all', label: 'All apps', match: () => true },
  { id: 'system', label: 'System', match: app => app.type === 'system' },
  { id: 'included', label: 'Included', match: app => app.access === 'included' },
  ...(isOnboardingPreview ? [{ id: 'unavailable', label: 'Unavailable', match: app => !app.canOpen }] : []),
]

export default function AppsOverview() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const apps = useApplicationAccess()
  const match = filters.find(option => option.id === filter).match
  const search = query.trim().toLowerCase()
  const results = apps.filter(app => match(app) && [app.name, app.description, availability[app.access].label]
    .some(value => value.toLowerCase().includes(search)))

  return (
    <section aria-label="Application catalogue" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter applications" className="flex flex-wrap gap-2">
          {filters.map(({ id, label }) => <button type="button" key={id} aria-pressed={filter === id}
            className="min-h-10 cursor-pointer rounded-control border border-accent/20 bg-surface px-3 text-sm font-medium hover:bg-panel aria-pressed:border-accent/40 aria-pressed:bg-panel aria-pressed:text-heading"
            onClick={() => setFilter(id)}>{label}</button>)}
        </div>
        <label className="relative w-full sm:w-64">
          <WorkspaceIcon name="search" className="pointer-events-none absolute top-3 left-3 size-5 text-accent" />
          <span className="sr-only">Search applications</span>
          <input className="stoxa-input workspace-search-input" type="search" value={query} onChange={event => setQuery(event.target.value)}
            placeholder="Search applications" />
        </label>
      </div>
      <p className="sr-only" role="status">{results.length} applications found</p>
      {results.length ? <ApplicationGrid applications={results} menuId="appsCatalogue" /> : (
        <WorkspaceEmptyState icon="search" title="No matching applications" description="Try another search or change the filter." />
      )}
    </section>
  )
}
