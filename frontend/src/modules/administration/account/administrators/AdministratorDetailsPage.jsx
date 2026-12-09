import { useCallback, useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { Mail, ShieldCheck, UserRound } from 'lucide-react'
import Button from '../../../../components/ui/Button.jsx'
import Input from '../../../../components/ui/Input.jsx'
import Modal from '../../../../components/ui/Modal.jsx'
import Select from '../../../../components/ui/Select.jsx'
import { adminRoleLabels, assignableAdminRoles, canManageAdministrators } from '../../../../constants/roles.js'
import { useAdminAuth } from '../../../admin-authentication/context/AdminAuthContext.jsx'
import PageHeader from '../../../workspace/components/PageHeader.jsx'
import { usePersonalisation } from '../../../workspace/features/personalisation/usePersonalisation.js'
import { formatPersonalDate } from '../../../workspace/utils/formatPersonalDate.js'
import { getAdministrator, resendAdministratorInvitation, updateAdministratorPermission, updateAdministratorRole,
  updateAdministratorStatus } from '../../services/administratorsApi.js'

const directoryPath = '/admin/account/administrators'

function lifecycleOptions(status) {
  if (status === 'ACTIVE') return [{ action: 'SUSPEND', label: 'Suspend access' }, { action: 'DEACTIVATE', label: 'Deactivate account' }]
  if (status === 'SUSPENDED') return [{ action: 'REACTIVATE', label: 'Reactivate account' }, { action: 'DEACTIVATE', label: 'Deactivate account' }]
  if (['INVITED', 'PENDING_SETUP', 'PENDING_SECURITY'].includes(status)) {
    return [{ action: 'CANCEL_INVITATION', label: 'Cancel invitation' }]
  }
  return []
}

function Detail({ label, value }) {
  if (value === undefined || value === null || value === '') return null
  return <div className="min-w-0"><dt className="text-xs font-medium uppercase tracking-[.12em]">{label}</dt>
    <dd className="mt-1 wrap-anywhere text-sm font-medium text-heading">{value}</dd></div>
}

export default function AdministratorDetailsPage() {
  const { preferences } = usePersonalisation()
  const { state } = useAdminAuth()
  const { adminId } = useParams()
  const location = useLocation()
  const [administrator, setAdministrator] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(location.state?.notice ?? '')
  const [role, setRole] = useState('')
  const [pending, setPending] = useState(false)
  const [dialogAction, setDialogAction] = useState(null)
  const [reason, setReason] = useState('')
  const allowed = canManageAdministrators(state.role)
  const isSelf = Boolean(adminId && adminId === state.adminId)

  const load = useCallback(async (signal) => {
    setLoading(true)
    setError('')
    try {
      const result = await getAdministrator(adminId, signal)
      setAdministrator(result)
      setRole(result.role)
    } catch (cause) {
      if (!signal?.aborted) setError(cause.message)
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [adminId])

  useEffect(() => {
    if (!allowed || !adminId || state.status !== 'authenticated') return
    const controller = new AbortController()
    getAdministrator(adminId, controller.signal).then(result => {
      if (!controller.signal.aborted) {
        setAdministrator(result)
        setRole(result.role)
        setLoading(false)
      }
    }).catch(cause => {
      if (!controller.signal.aborted) { setError(cause.message); setLoading(false) }
    })
    return () => controller.abort()
  }, [adminId, allowed, state.status])

  async function changeRole(event) {
    event.preventDefault()
    if (!assignableAdminRoles.includes(role) || role === administrator.role || isSelf) return
    setPending(true)
    setError('')
    setNotice('')
    try {
      setAdministrator(await updateAdministratorRole(adminId, role, state.csrfToken))
      setNotice('Administrator role updated.')
    } catch (cause) {
      setError(cause.message)
    } finally {
      setPending(false)
    }
  }

  async function resend() {
    setPending(true)
    setError('')
    setNotice('')
    try {
      await resendAdministratorInvitation(adminId, state.csrfToken)
      setNotice('Invitation resent.')
    } catch (cause) {
      setError(cause.message)
    } finally {
      setPending(false)
    }
  }

  async function toggleWorkspaceBypass() {
    if (!administrator || administrator.role === 'ORGANISATION_ADMIN') return
    const nextEnabled = !administrator.workspaceBypassEnabled
    setPending(true)
    setError('')
    setNotice('')
    try {
      setAdministrator(await updateAdministratorPermission(adminId, 'ORGANISATION_WORKSPACE_BYPASS', nextEnabled, state.csrfToken))
      setNotice(nextEnabled ? 'Organisation workspace bypass enabled.' : 'Organisation workspace bypass disabled.')
    } catch (cause) {
      setError(cause.message)
    } finally {
      setPending(false)
    }
  }

  async function confirmLifecycle(event) {
    event.preventDefault()
    if (!dialogAction || !reason.trim()) return
    setPending(true)
    setError('')
    setNotice('')
    try {
      const next = await updateAdministratorStatus(adminId, dialogAction.action, reason.trim(), state.csrfToken)
      setAdministrator(next)
      setDialogAction(null)
      setReason('')
      setNotice('Administrator status updated.')
    } catch (cause) {
      setError(cause.message)
    } finally {
      setPending(false)
    }
  }

  if (!allowed) return <div className="space-y-5">
    <PageHeader title="Administrator" description="Only a Super Admin can manage platform administrators." />
    <Button to="/admin/account" variant="outline">Return to Account</Button>
  </div>

  const name = [administrator?.firstName, administrator?.lastName].filter(Boolean).join(' ')
  return <div className="space-y-7">
    <PageHeader title={name || administrator?.username || 'Administrator'} description="Review this administrator’s identity and access." />
    <Button to={directoryPath} variant="text">All administrators</Button>
    {loading && <p role="status" className="text-sm">Loading administrator…</p>}
    {error && <div role="alert" className="workspace-frame rounded-panel p-5 text-sm">
      <p>{error}</p><Button variant="text" onClick={() => load()}>Try again</Button>
    </div>}
    {notice && <p role="status" className="workspace-frame rounded-panel p-4 text-sm text-heading">{notice}</p>}
    {administrator && <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)]">
      <section className="workspace-frame rounded-panel p-5 sm:p-7">
        <div className="mb-6 flex items-center gap-3">
          <span className="workspace-tile grid size-11 place-items-center rounded-xl text-heading"><UserRound className="size-5" aria-hidden="true" /></span>
          <h2 className="workspace-section-title">Identity</h2>
        </div>
        <dl className="grid gap-5 sm:grid-cols-2">
          <Detail label="Admin ID" value={administrator.adminId} />
          <Detail label="Username" value={administrator.username} />
          <Detail label="Email" value={administrator.email} />
          <Detail label="Phone" value={administrator.phoneNumber} />
          <Detail label="Job title" value={administrator.jobTitle} />
          <Detail label="Status" value={administrator.status?.replaceAll('_', ' ').toLowerCase()} />
          <Detail label="Invited" value={administrator.invitedAt ? formatPersonalDate(administrator.invitedAt, preferences, { includeTime: true }) : null} />
          <Detail label="Activated" value={administrator.activatedAt ? formatPersonalDate(administrator.activatedAt, preferences, { includeTime: true }) : null} />
        </dl>
      </section>
      <div className="space-y-6">
        <section className="workspace-frame rounded-panel p-5 sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <span className="workspace-tile grid size-11 place-items-center rounded-xl text-heading"><ShieldCheck className="size-5" aria-hidden="true" /></span>
            <h2 className="workspace-section-title">Role and access</h2>
          </div>
          <p className="mb-4 text-sm">Current role: <strong className="text-heading">{adminRoleLabels[administrator.role] ?? administrator.role}</strong></p>
          {isSelf ? <p className="text-sm">You cannot change your own role or account status here.</p> :
            <form onSubmit={changeRole} className="space-y-3">
              <label className="grid gap-2 text-sm font-medium text-heading">Assigned role
                <Select value={role} onChange={event => setRole(event.target.value)} disabled={pending}>
                  {assignableAdminRoles.map(value => <option key={value} value={value}>{adminRoleLabels[value]}</option>)}
                </Select>
              </label>
              <Button type="submit" variant="outline" disabled={pending || !state.csrfToken || role === administrator.role}>Save role</Button>
            </form>}
          {administrator.role !== 'ORGANISATION_ADMIN' && administrator.status !== 'DEACTIVATED' && (
            <div className="mt-5 border-t border-(--workspace-divider) pt-4">
              <p className="text-sm font-medium text-heading">Organisation workspace bypass</p>
              <p className="mt-1 text-xs text-body">
                {administrator.workspaceBypassEnabled
                  ? 'Enabled — signs directly into the internal STOXA Sandbox workspace.'
                  : 'Disabled — requires explicit permission to bypass organisation onboarding.'}
              </p>
              <Button type="button" variant="outline" className="mt-3" onClick={toggleWorkspaceBypass} disabled={pending || !state.csrfToken}>
                {administrator.workspaceBypassEnabled ? 'Revoke workspace bypass' : 'Grant workspace bypass'}
              </Button>
            </div>
          )}
        </section>
        {!isSelf && <section className="workspace-frame rounded-panel p-5 sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <span className="workspace-tile grid size-11 place-items-center rounded-xl text-heading"><Mail className="size-5" aria-hidden="true" /></span>
            <h2 className="workspace-section-title">Account lifecycle</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            {['INVITED', 'PENDING_SETUP', 'PENDING_SECURITY'].includes(administrator.status) &&
              <Button variant="outline" onClick={resend} disabled={pending || !state.csrfToken}>Resend invitation</Button>}
            {lifecycleOptions(administrator.status).map(option =>
              <Button key={option.action} variant="outline" disabled={pending || !state.csrfToken}
                onClick={() => { setReason(''); setDialogAction(option) }}>{option.label}</Button>)}
          </div>
          {!lifecycleOptions(administrator.status).length && administrator.status === 'DEACTIVATED' &&
            <p className="text-sm">This account is deactivated.</p>}
        </section>}
      </div>
    </div>}
    <Modal open={Boolean(dialogAction)} onClose={() => { if (!pending) setDialogAction(null) }}
      title={dialogAction?.label ?? 'Update administrator'}>
      <form onSubmit={confirmLifecycle} className="space-y-4">
        <p className="text-sm">This change will affect access for {name || administrator?.email}.</p>
        <label className="grid gap-2 text-sm font-medium text-heading">Reason
          <Input value={reason} onChange={event => setReason(event.target.value)} maxLength={500} required disabled={pending} />
        </label>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={pending || !reason.trim()}>{pending ? 'Updating…' : 'Confirm change'}</Button>
          <Button variant="outline" onClick={() => setDialogAction(null)} disabled={pending}>Cancel</Button>
        </div>
      </form>
    </Modal>
  </div>
}
