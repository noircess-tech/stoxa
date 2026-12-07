import { useState } from 'react'
import { KeyRound, ShieldCheck } from 'lucide-react'
import Button from '../../../components/ui/Button.jsx'
import Input from '../../../components/ui/Input.jsx'
import { validatePassword, passwordRequirements } from '../../authentication/validation/passwordSchema.js'
import { changeAdminPassword } from '../services/adminAccountApi.js'

export default function SecuritySection({ csrfToken, sessionExpiresAt, onSignOut }) {
  const [values, setValues] = useState({ currentPassword: '', password: '', confirmPassword: '' })
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const expiry = typeof sessionExpiresAt === 'string' ? Date.parse(sessionExpiresAt) : sessionExpiresAt

  async function submit(event) {
    event.preventDefault()
    if (!values.currentPassword) { setMessage('Enter your current password.'); return }
    const errors = validatePassword(values)
    if (Object.keys(errors).length) { setMessage(Object.values(errors)[0]); return }
    setPending(true)
    setMessage('')
    try {
      await changeAdminPassword({ currentPassword: values.currentPassword, password: values.password }, csrfToken)
      setValues({ currentPassword: '', password: '', confirmPassword: '' })
      setMessage('Password changed successfully.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setPending(false)
    }
  }

  async function signOut() {
    try {
      const result = await onSignOut()
      if (result?.form) setMessage(result.form)
    } catch {
      setMessage('We couldn’t sign you out. Please try again.')
    }
  }

  return (
    <section className="workspace-frame rounded-panel p-5 sm:p-7" aria-labelledby="admin-security-title">
      <div className="flex items-center gap-3">
        <div className="workspace-tile grid size-10 place-items-center rounded-xl text-heading"><ShieldCheck className="size-5" aria-hidden="true" /></div>
        <div>
          <h2 id="admin-security-title" className="workspace-section-title">Security</h2>
          <p className="mt-1 text-sm">Protect your administrator access.</p>
        </div>
      </div>
      {Number.isFinite(expiry) && <p className="mt-5 text-sm">Current session expires {new Date(expiry).toLocaleString()}.</p>}
      <form onSubmit={submit} className="mt-5 border-t border-(--workspace-divider) pt-5" aria-busy={pending}>
        <div className="mb-4 flex items-center gap-2 text-heading"><KeyRound aria-hidden="true" className="size-5" />
          <h3 className="text-base font-semibold">Change password</h3>
        </div>
        <p className="mb-5 max-w-xl text-sm">{passwordRequirements}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            ['currentPassword', 'Current password', 'current-password'],
            ['password', 'New password', 'new-password'],
            ['confirmPassword', 'Confirm new password', 'new-password'],
          ].map(([name, label, autoComplete]) => <label key={name} className="grid gap-2 text-sm font-medium text-heading">
            {label}<Input type="password" name={name} value={values[name]} autoComplete={autoComplete} required disabled={pending}
              onChange={event => setValues(current => ({ ...current, [name]: event.target.value }))} />
          </label>)}
        </div>
        <div className="mt-5"><Button type="submit" disabled={pending || !csrfToken}>{pending ? 'Changing…' : 'Change password'}</Button></div>
        {!csrfToken && <p className="mt-3 text-sm">Refresh your admin session to change your password.</p>}
        {message && <p role="status" className="mt-3 text-sm text-heading">{message}</p>}
      </form>
      <div className="mt-6 border-t border-(--workspace-divider) pt-5">
        <Button variant="outline" onClick={signOut}>Sign out of this session</Button>
      </div>
    </section>
  )
}
