import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessWizard from '../../components/shared/AccessWizard.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import PermissionMatrix from '../../components/permissions/PermissionMatrix.jsx'
import { useRoles } from '../../hooks/useRoles.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { assignPermissions } from '../../services/permissionService.js'

const steps = [
  { id: 'role', label: 'Assignment target', description: 'Choose the role to configure.' },
  { id: 'permissions', label: 'Permission matrix', description: 'Assign or revoke STOXA-defined permissions.' },
  { id: 'scope', label: 'Access scope', description: 'Set organisational and data boundaries.' },
  { id: 'review', label: 'Review & assign', description: 'Confirm the permission changes.' },
]

export default function AssignPermissionsPage({ basePath = '' }) {
  const navigate = useNavigate()
  const { state } = useAuth()
  const { items: roles, loading, error, refresh, orgId } = useRoles()
  const { items: permissionItems, loading: permsLoading, error: permsError, refresh: refreshPerms } = usePermissions()
  const [step, setStep] = useState(0)
  const [searchParams] = useSearchParams()
  const [roleId, setRoleId] = useState(searchParams.get('roleId') || '')
  const [selection, setSelection] = useState({ key: '', selected: [], scopeType: 'ORGANISATION' })
  const [dataScope, setDataScope] = useState('ALL_RECORDS')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const listPath = basePath ? `${basePath}/permissions` : '..'
  const role = roles.find(item => (item.id || item.roleId) === roleId)
  const availableCodes = useMemo(() => new Set(permissionItems.map(item => item.code || item.permissionCode || item.id).filter(Boolean)), [permissionItems])

  const roleDefaults = useMemo(() => {
    if (!role) return { selected: [], scopeType: 'ORGANISATION' }
    const roleCodes = (role.permissions || []).map(p => p.code || p.permissionCode || p.id || p).filter(Boolean)
    return {
      selected: roleCodes.filter(code => availableCodes.has(code)),
      scopeType: role.scopeType || 'ORGANISATION',
    }
  }, [role, availableCodes])

  const selectionKey = `${roleId}:${roleDefaults.scopeType}:${roleDefaults.selected.join('|')}`
  const selected = selection.key === selectionKey ? selection.selected : roleDefaults.selected
  const scopeType = selection.key === selectionKey ? selection.scopeType : roleDefaults.scopeType
  const setSelected = (next) => setSelection({ key: selectionKey, selected: typeof next === 'function' ? next(selected) : next, scopeType })
  const setScopeType = (nextScope) => setSelection({ key: selectionKey, selected, scopeType: nextScope })

  const selectedDetails = permissionItems
    .map(item => ({ code: item.code || item.permissionCode || item.id, label: item.name || item.label || item.code, module: item.module || item.category || '', resource: item.resource || '' }))
    .filter(item => item.code && selected.includes(item.code))

  function validateStep(index) {
    if (index === 0) return Boolean(roleId)
    if (index === 1) return selected.length > 0
    return true
  }

  async function submit() {
    if (!state?.csrfToken) { setSubmitError('Your session could not be verified. Refresh and try again.'); return }
    if (!roleId) { setSubmitError('Select a role.'); return }
    setBusy(true); setSubmitError('')
    try {
      await assignPermissions(orgId, { roleId, permissionCodes: selected, permissions: selected, scopeType, dataScope, notes: notes.trim() || undefined }, { csrfToken: state.csrfToken })
      navigate(listPath)
    } catch (err) { setSubmitError(err.message || 'Could not assign permissions.') } finally { setBusy(false) }
  }

  function next() {
    setSubmitError('')
    if (step === 0 && !roleId) { setSubmitError('Select a role before continuing.'); return }
    if (step === 1 && selected.length === 0) { setSubmitError('Select at least one permission, or go back to cancel.'); return }
    if (step < steps.length - 1) setStep(step + 1)
    else submit()
  }

  const ready = !loading && !permsLoading && !error && !permsError && permissionItems.length > 0

  return (
    <div className="space-y-6">
      {!ready && (
        <>
          <AccessHeader
            breadcrumbs={[
              { label: 'Access', to: basePath || '../..' },
              { label: 'Permissions', to: listPath },
              { label: 'Assign permissions' },
            ]}
            title="Assign permissions"
            description="Assign or revoke STOXA centrally defined permissions for an organisational role."
          />
          <AccessPageState loading={loading || permsLoading} error={error || permsError} onRetry={() => { refresh(); refreshPerms() }} empty={!loading && !permsLoading && !error && !permsError && permissionItems.length === 0} emptyTitle="No permissions available" emptyDescription="Permissions are centrally defined by STOXA and loaded from the backend. When available, you can assign or revoke them here." />
        </>
      )}

      {ready && (
        <AccessWizard
          breadcrumbs={[
            { label: 'Access', to: basePath || '../..' },
            { label: 'Permissions', to: listPath },
            { label: 'Assign permissions' },
          ]}
          eyebrow="Access · Permissions"
          title="Assign permissions"
          description="Assign or revoke STOXA centrally defined permissions for an organisational role."
          steps={steps}
          step={step}
          onStepChange={setStep}
          validateStep={validateStep}
          onBack={step > 0 ? () => setStep(step - 1) : undefined}
          onCancel={() => navigate(listPath)}
          canContinue={step !== 0 || Boolean(roleId)}
          onContinue={next}
          continueLabel={step === steps.length - 1 ? 'Save permission assignment' : 'Next Step'}
          busy={busy}
          final={step === steps.length - 1}
        >
          {step === 0 && (
            <div className="space-y-4">
              <label className="block max-w-xl">
                <span className="mb-1.5 block text-sm font-medium text-heading">Role</span>
                <select value={roleId} onChange={e => setRoleId(e.target.value)} className="stoxa-input">
                  <option value="">Select a role</option>
                  {roles.map(item => { const id = item.id || item.roleId; return <option key={id} value={id}>{item.name || item.roleName || id}</option> })}
                </select>
              </label>
              {role && (
                <div className="public-inset rounded-card p-4">
                  <p className="text-sm font-semibold text-heading">{role.name}</p>
                  <p className="mt-1 text-sm text-body">{role.description || 'No description provided.'}</p>
                  <p className="mt-3 text-xs text-body">Current scope: {role.scopeType || 'Not set'} · Current permissions: {Array.isArray(role.permissions) ? role.permissions.length : role.permissionCount ?? 0}</p>
                </div>
              )}
              {!roles.length && <p className="text-sm text-body">No roles found. Create a role first, then assign permissions.</p>}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="public-inset rounded-control px-4 py-3 text-sm text-body">
                <span className="font-medium text-heading">Central catalogue:</span> these permissions are defined by STOXA. Selecting or clearing a permission assigns or revokes it for the selected role.
              </div>
              <PermissionMatrix items={permissionItems} selected={selected} onChange={setSelected} emptyMessage="No permissions available from backend." />
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-5 max-w-2xl">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-heading">Organisational scope</span>
                <select value={scopeType} onChange={e => setScopeType(e.target.value)} className="stoxa-input">
                  <option value="ORGANISATION">Organisation</option>
                  <option value="BUSINESS_UNIT">Business unit</option>
                  <option value="DEPARTMENT">Department</option>
                  <option value="SELF">Self (own records)</option>
                </select>
                <span className="mt-1.5 block text-xs text-body">Controls where the role can act. Final enforcement is applied by the backend.</span>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-heading">Data scope</span>
                <select value={dataScope} onChange={e => setDataScope(e.target.value)} className="stoxa-input">
                  <option value="ALL_RECORDS">All records in scope</option>
                  <option value="ASSIGNED_RECORDS">Assigned records only</option>
                  <option value="OWN_RECORDS">Own records only</option>
                  <option value="TEAM_RECORDS">Team / department records</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-heading">Configuration note (optional)</span>
                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={4} className="stoxa-input min-h-24 py-3" placeholder="Optional note for administrators about this assignment." />
              </label>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="public-inset rounded-card p-4"><p className="text-xs text-body">Role</p><p className="mt-1 text-sm font-semibold text-heading">{role?.name || '—'}</p></div>
                <div className="public-inset rounded-card p-4"><p className="text-xs text-body">Scope</p><p className="mt-1 text-sm font-semibold text-heading">{scopeType.replace('_', ' ')} / {dataScope.replaceAll('_', ' ')}</p></div>
              </div>
              <div>
                <p className="text-sm font-medium text-heading">Permissions to assign ({selectedDetails.length})</p>
                <div className="mt-3 max-h-72 overflow-auto rounded-card border border-[var(--workspace-line)]">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-surface/60 text-body"><tr><th className="px-4 py-2 font-medium">Code</th><th className="px-4 py-2 font-medium">Permission</th></tr></thead>
                    <tbody className="divide-y divide-[var(--workspace-divider)]">
                      {selectedDetails.map(item => <tr key={item.code}><td className="px-4 py-2 text-body">{item.code}</td><td className="px-4 py-2 text-heading">{item.module} · {item.resource} · {item.label}</td></tr>)}
                      {selectedDetails.length === 0 && <tr><td className="px-4 py-3 text-body" colSpan={2}>No permissions selected.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
              {notes.trim() && <div className="public-inset rounded-card p-4"><p className="text-xs text-body">Note</p><p className="mt-1 text-sm text-heading">{notes}</p></div>}
            </div>
          )}

          <ErrorMessage className="mt-4">{submitError}</ErrorMessage>
        </AccessWizard>
      )}
    </div>
  )
}
