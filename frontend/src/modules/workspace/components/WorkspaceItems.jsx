import { BriefcaseBusiness, Layers3, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import Button from '../../../components/ui/Button.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { useApplicationAccess } from '../hooks/useApplicationAccess.js'
import { useWorkspace } from '../hooks/useWorkspace.js'
import { useWorkspaceNavigation } from '../hooks/useWorkspaceNavigation.js'
import { getWorkspaceItems } from '../services/workspace.service.js'
import { usePersonalisation } from '../features/personalisation/usePersonalisation.js'
import { formatPersonalDate } from '../utils/formatPersonalDate.js'
import WorkspaceEmptyState from './WorkspaceEmptyState.jsx'

const labels = {
  work: { title: 'Work', icon: 'work', absent: 'Tasks and approvals will appear here when work management is connected.', emptyTitle: 'No assigned work',
    empty: 'Assigned work will appear here.' },
  spaces: { title: 'Space', icon: 'spaces', absent: 'Authorised spaces will appear here when space management is connected.', emptyTitle: 'No spaces assigned',
    empty: 'Spaces assigned to your account will appear here.' },
}

export default function WorkspaceItems({ resource }) {
  const { demo } = useWorkspace()
  if (!demo) return <LiveWorkspaceItems resource={resource} />
  if (resource === 'spaces') {
    return (
      <WorkspaceEmptyState icon="spaces" title={'Space access for ' + demo.plan.name}
        description="The subscription catalogue currently has no published Space entitlements or limits for this plan.">
        <p className="w-full text-sm">Locations in this perspective · {demo.scopedBranches.join(', ')}</p>
      </WorkspaceEmptyState>
    )
  }
  return <WorkspaceItemList resource={resource} items={demo.records} demo={demo} />
}

function LiveWorkspaceItems({ resource }) {
  const { workspace: { organisation, access } } = useWorkspace()
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const enabled = access?.resources?.[resource] === true
  const resourceKey = JSON.stringify([organisation.id, resource, access?.revision, attempt])
  const label = labels[resource]

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    getWorkspaceItems(organisation.id, resource, controller.signal).then(items => {
      if (!controller.signal.aborted) setResult({ resourceKey, items })
    }, () => {
      if (!controller.signal.aborted) setResult({ resourceKey, error: true })
    })
    return () => controller.abort()
  }, [enabled, organisation.id, resource, resourceKey])

  const current = result?.resourceKey === resourceKey ? result : null
  if (!enabled || current?.items === null) {
    return <WorkspaceEmptyState icon={label.icon} title={label.title + ' unavailable'} description={label.absent} />
  }
  if (!current) return <Spinner label={'Loading ' + label.title.toLowerCase()} />
  if (current.error) {
    return <WorkspaceEmptyState icon={label.icon} title={label.title + ' unavailable'} description="Try loading this view again.">
      <Button variant="outline" onClick={() => setAttempt(value => value + 1)}>Try again</Button>
    </WorkspaceEmptyState>
  }
  return <WorkspaceItemList resource={resource} items={current.items} />
}

function WorkspaceItemList({ resource, items: source, demo }) {
  const { preferences } = usePersonalisation()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const applications = useApplicationAccess().filter(app => app.canOpen)
  const path = useWorkspaceNavigation()
  const label = labels[resource]
  const items = source.filter(item => !item.applicationId || applications.some(app => app.id === item.applicationId))
  if (!items.length) return <WorkspaceEmptyState icon={label.icon} title={label.emptyTitle} description={label.empty} />
  const categories = [...new Set(items.map(item => item.category || item.status).filter(Boolean))]
  const activeCategory = categories.includes(category) ? category : ''
  const search = query.trim().toLowerCase()
  const matches = items.filter(item =>
    (!activeCategory || (item.category || item.status) === activeCategory) &&
    [item.title, item.description, item.status, item.category].some(value => value?.toLowerCase().includes(search)))
  const Icon = resource === 'spaces' ? Layers3 : BriefcaseBusiness
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <label className="workspace-frame flex min-h-11 w-full max-w-sm items-center gap-3 rounded-control px-3">
          <Search size={18} strokeWidth={1.5} aria-hidden="true" />
          <input type="search" value={query} onChange={event => setQuery(event.target.value)}
            aria-label={'Search ' + label.title.toLowerCase()} placeholder={'Search ' + label.title.toLowerCase()}
            className="min-h-11 w-full min-w-0 bg-transparent text-sm text-heading" />
        </label>
        {categories.length > 0 && (
          <select aria-label={'Filter ' + label.title.toLowerCase()} value={activeCategory} onChange={event => setCategory(event.target.value)}
            className="min-h-11 rounded-control border border-(--workspace-line) bg-raised px-3 text-sm text-heading">
            <option value="">All categories</option>
            {categories.map(value => <option key={value}>{value}</option>)}
          </select>
        )}
      </div>
      {matches.length ? (
        <ul className={resource === 'spaces' ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' : 'divide-y divide-(--workspace-divider) border-y border-(--workspace-divider)'}>
          {matches.map(item => {
            const app = applications.find(candidate => candidate.id === item.applicationId)
            const timestamp = Date.parse(item.dueAt)
            const meta = [item.category, item.status, Number.isFinite(timestamp) ? 'Due ' + formatPersonalDate(timestamp, preferences) : null]
              .filter(Boolean).join(' · ')
            return (
              <li key={item.id} className={`flex flex-wrap items-center justify-between gap-3 py-4
                ${resource === 'spaces' ? 'workspace-app-card rounded-card px-4' : ''}`}>
                <div className="flex min-w-0 items-center gap-3">
                  <span className="workspace-tile grid size-11 shrink-0 place-items-center rounded-control text-heading">
                    <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-semibold wrap-anywhere text-heading">{item.title}</h2>
                    {meta && <p className="mt-1 text-xs" aria-live={demo ? 'polite' : undefined}>{meta}</p>}
                    {item.description && <p className="mt-1 text-sm wrap-anywhere">{item.description}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {app && <Button variant="outline" to={path(demo ? app.path + '?record=' + encodeURIComponent(item.id) : app.path)}>
                    {demo ? 'Open record' : 'Open ' + app.name}
                  </Button>}
                  {demo?.canApprove && item.status === 'Awaiting approval' && (
                    <Button onClick={() => demo.approveRecord(item.id)}>Approve sample</Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      ) : <p role="status" className="py-4 text-sm">No matching items. Try another search or category.</p>}
    </>
  )
}
