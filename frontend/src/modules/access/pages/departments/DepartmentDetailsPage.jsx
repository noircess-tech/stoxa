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
import { deleteDepartment, getDepartment, updateDepartment } from '../../services/departmentService.js'
import { accessStatuses } from '../../utils/accessConstants.js'
import { formatName } from '../../utils/accessFormatters.js'

export default function DepartmentDetailsPage({ basePath = '' }) {
  const { departmentId } = useParams()
  const navigate = useNavigate()
  const { state } = useAuth()
  const { orgId, items: departments } = useDepartments()
  const { items: businessUnits } = useBusinessUnits()
  const { items: users } = useUsers()
  const { data, loading, error, refresh } = useAccessResource(
    ({ signal }) => getDepartment(orgId, departmentId, { signal }),
    [orgId, departmentId]
  )
  const item = data?.department || data
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [form, setForm] = useState({
    name: '',
    description: '',
    parentDepartmentId: '',
    businessUnitId: '',
    managerUserId: '',
    status: 'ACTIVE',
  })

  const listPath = basePath ? `${basePath}/departments` : '..'

  function startEdit() {
    if (!item) return
    setForm({
      name: item.name || '',
      description: item.description || '',
      parentDepartmentId: item.parentDepartmentId || item.parent?.id || '',
      businessUnitId: item.businessUnitId || '',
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
      await updateDepartment(orgId, item.id || departmentId, form, { csrfToken: state.csrfToken })
      setEditing(false)
      refresh()
    } catch (err) {
      setActionError(err.message || 'Could not save department.')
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
      await deleteDepartment(orgId, item.id || departmentId, { csrfToken: state.csrfToken })
      navigate(listPath)
    } catch (err) {
      setActionError(err.message || 'Could not remove department.')
    } finally {
      setBusy(false)
      setConfirmDelete(false)
    }
  }

  const relatedUnits = businessUnits.filter(unit => (unit.departmentId || unit.department?.id) === (item?.id || departmentId))
  const relatedMembers = Array.isArray(item?.members)
    ? item.members
    : users.filter(u => (u.departmentId || u.department?.id) === (item?.id || departmentId) || (Array.isArray(u.departmentIds) && u.departmentIds.includes(item?.id || departmentId)))
  const childDepartments = departments.filter(d => (d.parentDepartmentId || d.parent?.id) === (item?.id || departmentId))
  const statusKey = String(item?.status || 'ACTIVE').toUpperCase()

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '..' },
          { label: 'Departments', to: listPath },
          { label: item?.name || 'Department details' },
        ]}
        title={item?.name || 'Department'}
        description={item?.description || 'Review department structure, leadership, and assigned teams.'}
        action={
          !editing && item ? (
            <Button onClick={startEdit} disabled={!state?.csrfToken}>
              Edit department
            </Button>
          ) : (
            <Button variant="outline" to={listPath}>
              All departments
            </Button>
          )
        }
      />

      <AccessPageState
        loading={loading}
        error={error}
        onRetry={refresh}
        empty={!loading && !error && !item}
        emptyTitle="Department not found"
        emptyDescription="This department record is not available."
      />
      <ErrorMessage>{actionError}</ErrorMessage>

      {item && (
        <>
          <AccessSectionCard
            title={editing ? 'Edit department' : 'Department details'}
            description={editing ? 'Update department metadata, hierarchy, or manager.' : 'Organisational hierarchy, leadership, and lifecycle status.'}
            actions={
              !editing ? (
                <Button variant="outline" onClick={() => setConfirmDelete(true)} disabled={!state?.csrfToken}>
                  Remove department
                </Button>
              ) : null
            }
          >
            {!editing ? (
              <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-xs text-body">Manager</dt>
                  <dd className="mt-1 text-sm font-medium text-heading">{item.manager?.name || item.managerName || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Parent department</dt>
                  <dd className="mt-1 text-sm font-medium text-heading">{item.parent?.name || item.parentDepartmentName || 'None'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Status</dt>
                  <dd className="mt-1 text-sm font-medium text-heading">{accessStatuses[statusKey] || item.status || 'Active'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Members</dt>
                  <dd className="mt-1 text-sm font-medium text-heading tabular-nums">{relatedMembers.length}</dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Associated business units</dt>
                  <dd className="mt-1 text-sm font-medium text-heading tabular-nums">{relatedUnits.length}</dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Sub-departments</dt>
                  <dd className="mt-1 text-sm font-medium text-heading tabular-nums">{childDepartments.length}</dd>
                </div>
              </dl>
            ) : (
              <div className="max-w-2xl space-y-4">
                <Input label="Department name" value={form.name} onChange={e => setField('name', e.target.value)} />
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-heading">Description</span>
                  <textarea value={form.description} onChange={e => setField('description', e.target.value)} rows={4} className="stoxa-input min-h-24 py-3" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-heading">Parent department</span>
                  <select value={form.parentDepartmentId} onChange={e => setField('parentDepartmentId', e.target.value)} className="stoxa-input">
                    <option value="">No parent department</option>
                    {departments
                      .filter(d => (d.id || d.departmentId) !== (item.id || departmentId))
                      .map(d => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-heading">Business unit</span>
                  <select value={form.businessUnitId} onChange={e => setField('businessUnitId', e.target.value)} className="stoxa-input">
                    <option value="">No business unit</option>
                    {businessUnits.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.name}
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
            <div className="grid gap-6 lg:grid-cols-2">
              <AccessSectionCard title="Department members" description="Users assigned to this department.">
                {relatedMembers.length ? (
                  <ul className="space-y-2">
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
                  <p className="text-sm text-body">No users are assigned to this department yet.</p>
                )}
              </AccessSectionCard>

              <AccessSectionCard title="Associated business units" description="Operating locations linked to this department.">
                {relatedUnits.length ? (
                  <ul className="space-y-2">
                    {relatedUnits.map(unit => (
                      <li key={unit.id} className="flex items-center justify-between gap-3 rounded-control border border-[var(--workspace-divider)] px-3.5 py-2.5 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-heading">{unit.name}</p>
                          <p className="truncate text-xs text-body">{unit.type || 'Unit'}</p>
                        </div>
                        <Link
                          to={`${basePath ? `${basePath}/business-units` : '../../business-units'}/${encodeURIComponent(unit.id)}`}
                          className="shrink-0 text-xs font-medium text-heading hover:text-accent"
                        >
                          View
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-body">No business units linked to this department.</p>
                )}
              </AccessSectionCard>
            </div>
          )}
        </>
      )}

      <AccessConfirmDialog
        open={confirmDelete}
        title="Remove department"
        description="Remove this department if it is no longer needed."
        confirmLabel="Remove department"
        onConfirm={doDelete}
        onClose={() => setConfirmDelete(false)}
        busy={busy}
      />
    </div>
  )
}
