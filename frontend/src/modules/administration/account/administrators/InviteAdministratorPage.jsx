import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import Button from '../../../../components/ui/Button.jsx'
import Input from '../../../../components/ui/Input.jsx'
import Select from '../../../../components/ui/Select.jsx'
import { adminRoleLabels, assignableAdminRoles, canManageAdministrators } from '../../../../constants/roles.js'
import { useAdminAuth } from '../../../admin-authentication/context/AdminAuthContext.jsx'
import PageHeader from '../../../workspace/components/PageHeader.jsx'
import { inviteAdministrator } from '../../services/administratorsApi.js'

const directoryPath = '/admin/account/administrators'

export default function InviteAdministratorPage() {
  const { state } = useAdminAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('PLATFORM_ADMIN')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  if (!canManageAdministrators(state.role)) return <div className="space-y-5">
    <PageHeader title="Invite administrator" description="Only a Super Admin can invite platform administrators." />
    <Button to="/admin/account" variant="outline">Return to Account</Button>
  </div>

  async function submit(event) {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Enter a valid email address.'); return }
    if (!assignableAdminRoles.includes(role)) { setError('Choose an administrator role.'); return }
    setPending(true)
    setError('')
    try {
      const administrator = await inviteAdministrator({ email: email.trim().toLowerCase(), role }, state.csrfToken)
      navigate(`${directoryPath}/${encodeURIComponent(administrator.adminId)}`, { replace: true,
        state: { notice: 'Invitation sent.' } })
    } catch (cause) {
      setError(cause.message)
    } finally {
      setPending(false)
    }
  }

  return <div className="space-y-7">
    <PageHeader title="Invite administrator" description="Send a private invitation to a STOXA platform administrator." />
    <section className="workspace-frame max-w-2xl rounded-panel p-5 sm:p-7">
      <div className="mb-6 flex items-center gap-3">
        <span className="workspace-tile grid size-11 place-items-center rounded-xl text-heading"><UserPlus className="size-5" aria-hidden="true" /></span>
        <p className="text-sm">The invitee will verify the invitation and set their username and password.</p>
      </div>
      <form onSubmit={submit} className="space-y-5" aria-busy={pending}>
        <label className="grid gap-2 text-sm font-medium text-heading">Email address
          <Input type="email" value={email} autoComplete="email" required disabled={pending}
            onChange={event => setEmail(event.target.value)} />
        </label>
        <label className="grid gap-2 text-sm font-medium text-heading">Administrator role
          <Select value={role} disabled={pending} onChange={event => setRole(event.target.value)}>
            {assignableAdminRoles.map(value => <option key={value} value={value}>{adminRoleLabels[value]}</option>)}
          </Select>
        </label>
        <p className="text-sm">Role access is enforced by the platform. You can review the account after sending the invitation.</p>
        {error && <p role="alert" className="text-sm text-heading">{error}</p>}
        <div className="flex flex-wrap gap-3 border-t border-(--workspace-divider) pt-5">
          <Button type="submit" disabled={pending || !state.csrfToken}>{pending ? 'Sending…' : 'Send invitation'}</Button>
          <Button to={directoryPath} variant="outline">Cancel</Button>
        </div>
      </form>
    </section>
  </div>
}
