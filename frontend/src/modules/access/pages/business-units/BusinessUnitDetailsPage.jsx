import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../../components/ui/Button.jsx'
import Input from '../../../../components/ui/Input.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessConfirmDialog from '../../components/shared/AccessConfirmDialog.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AccessSectionCard from '../../components/shared/AccessSectionCard.jsx'
import { useAccessResource } from '../../hooks/useAccessResource.js'
import { useBusinessUnits } from '../../hooks/useBusinessUnits.js'
import { useDepartments } from '../../hooks/useDepartments.js'
import { useUsers } from '../../hooks/useUsers.js'
import { deleteBusinessUnit, getBusinessUnit, updateBusinessUnit } from '../../services/businessUnitService.js'
import { accessStatuses } from '../../utils/accessConstants.js'
import { formatName } from '../../utils/accessFormatters.js'

export default function BusinessUnitDetailsPage({ basePath = '' }) {
  const { businessUnitId } = useParams()
  const navigate = useNavigate()
  const { state } = useAuth()
  const { orgId } = useBusinessUnits()
  const { items: departments } = useDepartments()
  const { items: users } = useUsers()
  const { data, loading, error, refresh } = useAccessResource(
    ({ signal }) => getBusinessUnit(orgId, businessUnitId, { signal }),
    [orgId, businessUnitId]
  )
  const item = data?.businessUnit || data
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [form, setForm] = useState({
    name: '',
    description: '',
    type: 'BRANCH',
    departmentId: '',
    managerUserId: '',
    status: 'ACTIVE',
  })

  const listPath = basePath ? `${basePath}/business-units` : '..'

  function startEdit() {
    if (!item) return
    setForm({
      name: item.name || '',
      description: item.description || '',
      type: item.type || 'BRANCH',
      departmentId: item.departmentId || item.department?.id || '',
      managerUserId: item.managerUserId || item.manager?.id || '',
      status: item.status || 'ACTIVE',
    })
    setEditing(true)
  }

  const setField = (name, value) => setForm(v => ({ ...v, [name]: value }))

  async function save() {
    if (!state?.csrfToken) {
      setActionError('Your session could not be verified. Refresh and try again.')
      return
    }
    setBusy(true)
    setActionError('')
    try {
      await updateBusinessUnit(orgId, item.id || businessUnitId, form, { csrfToken: state.csrfToken })
      setEditing(false)
      refresh()
    } catch (err) {
      setActionError(err.message || 'Could not save business unit.')
    } finally {
      setBusy(false)
    }
  }

  async function doDelete() {
    if (!state?.csrfToken) {
      setActionError('Your session could not be verified. Refresh and try again.')
      return
    }
    setBusy(true)
    setActionError('')
    try {
      await deleteBusinessUnit(orgId, item.id || businessUnitId, { csrfToken: state.csrfToken })
      navigate(listPath)
    } catch (err) {
      setActionError(err.message || 'Could not remove business unit.')
    } finally {
      setBusy(false)
      setConfirmDelete(false)
    }
  }

  const relatedMembers = Array.isArray(item?.members)
    ? item.members
    : users.filter(u => (u.businessUnitId || u.businessUnit?.id) === (item?.id || businessUnitId) || (Array.isArray(u.businessUnitIds) && u.businessUnitIds.includes(item?.id || businessUnitId)))
  const statusKey = String(item?.status || 'ACTIVE').toUpperCase()

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '..' },
          { label: 'Business Units', to: listPath },
          { label: item?.name || 'Business unit details' },
        ]}
        title={item?.name || 'Business unit'}
        description={item?.description || 'Review business unit configuration, department link, and assigned users.'}
        action={
          !editing && item ? (
            <Button onClick={startEdit} disabled={!state?.csrfToken}>
              Edit business unit
            </Button>
          ) : (
            <Button variant="outline" to={listPath}>
              All business units
            </Button>
          )
        }
      />

      <AccessPageState
        loading={loading}
        error={error}
        onRetry={refresh}
        empty={!loading && !error && !item}
        emptyTitle="Business unit not found"
        emptyDescription="This business unit record is not available."
      />
      <ErrorMessage>{actionError}</ErrorMessage>

      {item && (
        <>
          <AccessSectionCard
            title={editing ? 'Edit business unit' : 'Business unit profile'}
            description={editing ? 'Update operating unit type, department association, or manager.' : 'Operating unit details and status.'}
            actions={
              !editing ? (
                <Button variant="outline" onClick={() => setConfirmDelete(true)} disabled={!state?.csrfToken}>
                  Remove business unit
                </Button>
              ) : null
            }
          >
            {!editing ? (
              <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-xs text-body">Type</dt>
                  <dd className="mt-1 text-sm font-medium text-heading">{item.type || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Manager</dt>
                  <dd className="mt-1 text-sm font-medium text-heading">{item.manager?.name || item.managerName || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Status</dt>
                  <dd className="mt-1 text-sm font-medium text-heading">{accessStatuses[statusKey] || item.status || 'Active'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Department</dt>
                  <dd className="mt-1 text-sm font-medium text-heading">{item.department?.name || item.departmentName || 'Independent'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Assigned members</dt>
                  <dd className="mt-1 text-sm font-medium text-heading tabular-nums">{relatedMembers.length}</dd>
                </div>
              </dl>
            ) : (
              <div className="max-w-2xl space-y-4">
                <Input label="Business unit name" value={form.name} onChange={e => setField('name', e.target.value)} />
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-heading">Type</span>
                  <select value={form.type} onChange={e => setField('type', e.target.value)} className="stoxa-input">
                    {['BRANCH', 'STORE', 'OFFICE', 'WAREHOUSE', 'UNIT'].map(v => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-heading">Description</span>
                  <textarea value={form.description} onChange={e => setField('description', e.target.value)} rows={4} className="stoxa-input min-h-24 py-3" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-heading">Department</span>
                  <select value={form.departmentId} onChange={e => setField('departmentId', e.target.value)} className="stoxa-input">
                    <option value="">Independent / No department</option>
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-heading">Manager</span>
                  <select value={form.managerUserId} onChange={e => setField('managerUserId', e.target.value)} className="stoxa-input">
                    <option value="">No manager</option>
                    {users.map(u => {
                      const id = u.id || u.userId
                      const name = formatName(u)
                      return (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      )
                    })}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-heading">Status</span>
                  <select value={form.status} onChange={e => setField('status', e.target.value)} className="stoxa-input">
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </label>
                <div className="flex flex-wrap gap-3">
                  <Button onClick={save} disabled={busy}>
                    {busy ? 'Saving...' : 'Save changes'}
                  </Button>
                  <Button variant="outline" onClick={() => setEditing(false)} disabled={busy}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </AccessSectionCard>

          {!editing && (
            <AccessSectionCard title="Assigned members" description="Users scoped to this business unit.">
              {relatedMembers.length ? (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {relatedMembers.map(member => (
                    <li key={member.id || member.email} className="flex items-center justify-between gap-3 rounded-control border border-[var(--workspace-divider)] px-3.5 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-heading">{formatName(member)}</p>
                        <p className="truncate text-xs text-body">{member.email}</p>
                      </div>
                      <Link
                        to={`${basePath ? `${basePath}/users` : '../../users'}/${encodeURIComponent(member.id || member.email)}`}
                        className="shrink-0 text-xs font-medium text-heading hover:text-accent"
                      >
                        View
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-body">No users are assigned to this business unit yet.</p>
              )}
            </AccessSectionCard>
          )}
        </>
      )}

      <AccessConfirmDialog
        open={confirmDelete}
        title="Remove business unit"
        description="Remove this business unit if it is no longer needed."
        confirmLabel="Remove business unit"
        onConfirm={doDelete}
        onClose={() => setConfirmDelete(false)}
        busy={busy}
      />
    </div>
  )
}
