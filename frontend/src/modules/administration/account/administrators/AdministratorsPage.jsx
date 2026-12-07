import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, ShieldUser, UserPlus } from 'lucide-react'
import Button from '../../../../components/ui/Button.jsx'
import Input from '../../../../components/ui/Input.jsx'
import Select from '../../../../components/ui/Select.jsx'
import { adminRoleLabels, canManageAdministrators } from '../../../../constants/roles.js'
import { useAdminAuth } from '../../../admin-authentication/context/AdminAuthContext.jsx'
import PageHeader from '../../../workspace/components/PageHeader.jsx'
import { listAdministrators } from '../../services/administratorsApi.js'

const directoryPath = '/admin/account/administrators'

export default function AdministratorsPage() {
  const { state } = useAdminAuth()
  const [administrators, setAdministrators] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('ALL')
  const allowed = canManageAdministrators(state.role)

  const load = useCallback(async (signal) => {
    setLoading(true)
    setError('')
    try {
      setAdministrators(await listAdministrators(signal))
    } catch (cause) {
      if (!signal?.aborted) setError(cause.message)
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!allowed || state.status !== 'authenticated') return
    const controller = new AbortController()
    listAdministrators(controller.signal).then(result => {
      if (!controller.signal.aborted) { setAdministrators(result); setLoading(false) }
    }).catch(cause => {
      if (!controller.signal.aborted) { setError(cause.message); setLoading(false) }
    })
    return () => controller.abort()
  }, [allowed, state.status])

  const filtered = useMemo(() => administrators.filter(admin => {
    const haystack = [admin.adminId, admin.username, admin.email, admin.firstName, admin.lastName]
      .filter(Boolean).join(' ').toLowerCase()
    return haystack.includes(query.trim().toLowerCase()) && (status === 'ALL' || admin.status === status)
  }), [administrators, query, status])

  if (!allowed) return <div className="space-y-5">
    <PageHeader title="Administrators" description="Only a Super Admin can manage platform administrators." />
    <Button to="/admin/account" variant="outline">Return to Account</Button>
  </div>

  return <div className="space-y-7">
    <PageHeader title="Administrators" description="Manage platform identities, invitations and access lifecycle.">
      <Button to={`${directoryPath}/invite`}><UserPlus aria-hidden="true" className="size-4" />Invite administrator</Button>
    </PageHeader>
    <div className="workspace-frame rounded-panel p-5 sm:p-7">
      <div className="flex flex-wrap items-end gap-3">
        <label className="relative min-w-52 flex-1 text-sm font-medium text-heading">
          Search administrators
          <Search aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 size-4 text-body" />
          <Input value={query} onChange={event => setQuery(event.target.value)} placeholder="Name, username, email or Admin ID"
            className="mt-2 pl-10" />
        </label>
        <label className="min-w-40 text-sm font-medium text-heading">Status
          <Select className="mt-2" value={status} onChange={event => setStatus(event.target.value)}>
            <option value="ALL">All statuses</option>
            {['INVITED', 'PENDING_SETUP', 'PENDING_SECURITY', 'ACTIVE', 'SUSPENDED', 'DEACTIVATED'].map(value =>
              <option key={value} value={value}>{value.replaceAll('_', ' ').toLowerCase()}</option>)}
          </Select>
        </label>
      </div>
      {loading && <p role="status" className="mt-6 text-sm">Loading administrators…</p>}
      {error && <div role="alert" className="mt-6 rounded-card border border-(--workspace-line) p-4 text-sm">
        <p>{error}</p><Button variant="text" onClick={() => load()}>Try again</Button>
      </div>}
      {!loading && !error && filtered.length === 0 && <p role="status" className="mt-6 text-sm">
        {administrators.length ? 'No administrators match those filters.' : 'No administrators have been returned yet.'}
      </p>}
      {!loading && !error && filtered.length > 0 && <ul className="mt-6 divide-y divide-(--workspace-divider)">
        {filtered.map(admin => {
          const name = [admin.firstName, admin.lastName].filter(Boolean).join(' ') || admin.username || admin.email
          return <li key={admin.adminId} className="py-4 first:pt-0 last:pb-0">
            <Link to={`${directoryPath}/${encodeURIComponent(admin.adminId)}`}
              className="group flex min-h-14 flex-wrap items-center justify-between gap-3 rounded-control px-2 py-1 hover:bg-panel/40 focus-visible:outline-2 focus-visible:outline-accent">
              <div className="flex min-w-0 items-center gap-3">
                <span className="workspace-tile grid size-10 shrink-0 place-items-center rounded-xl text-heading">
                  <ShieldUser aria-hidden="true" className="size-5" />
                </span>
                <span className="min-w-0"><span className="block truncate font-medium text-heading group-hover:underline">{name}</span>
                  <span className="block truncate text-xs">{admin.email}</span></span>
              </div>
              <span className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-(--workspace-line) px-2.5 py-1 text-heading">{adminRoleLabels[admin.role] ?? admin.role}</span>
                <span className="rounded-full border border-(--workspace-line) px-2.5 py-1">{admin.status?.replaceAll('_', ' ').toLowerCase()}</span>
              </span>
            </Link>
          </li>
        })}
      </ul>}
    </div>
  </div>
}
