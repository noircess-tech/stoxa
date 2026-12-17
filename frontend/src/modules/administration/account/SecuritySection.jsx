import { useState } from 'react'
import { ChevronRight, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import Button from '../../../components/ui/Button.jsx'
import Input from '../../../components/ui/Input.jsx'
import { passwordRequirements, validatePassword } from '../../authentication/validation/passwordSchema.js'
import { changeAdminPassword } from '../services/adminAccountApi.js'

const emptyValues = { currentPassword: '', password: '', confirmPassword: '' }

function PasswordField({ label, name, value, onChange, autoComplete, disabled }) {
  const [visible, setVisible] = useState(false)
  return (
    <label className="grid gap-2 text-sm font-medium text-heading">
      {label}
      <span className="relative block">
        <Input name={name} value={value} type={visible ? 'text' : 'password'}
          autoComplete={autoComplete} required disabled={disabled} onChange={onChange}
          className="w-full pr-12" />
        <button type="button" aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          aria-pressed={visible} disabled={disabled} onClick={() => setVisible(current => !current)}
          className="absolute inset-y-0 right-0 grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-control text-body hover:text-heading focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          {visible ? <EyeOff className="size-[18px]" aria-hidden="true" /> : <Eye className="size-[18px]" aria-hidden="true" />}
        </button>
      </span>
    </label>
  )
}

export default function SecuritySection({ csrfToken, onPasswordChanged, desktop = false, routed = false, editingPage = false, onEdit, onCancel }) {
  const [localEditing, setLocalEditing] = useState(false)
  const editing = routed ? editingPage : localEditing
  const [values, setValues] = useState(emptyValues)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  function close() {
    if (pending) return
    setValues(emptyValues)
    setError('')
    if (routed) onCancel()
    else setLocalEditing(false)
  }

  async function submit(event) {
    event.preventDefault()
    if (!values.currentPassword) { setError('Enter your current password.'); return }
    const errors = validatePassword(values)
    if (Object.keys(errors).length) { setError(Object.values(errors)[0]); return }
    if (!csrfToken) { setError('Your admin session has ended. Sign in again.'); return }
    setPending(true)
    setError('')
    try {
      await changeAdminPassword({ currentPassword: values.currentPassword, password: values.password }, csrfToken)
      setValues(emptyValues)
      onPasswordChanged()
    } catch (cause) {
      setError(cause.code === 'CURRENT_PASSWORD_INVALID'
        ? 'The current password is incorrect.' : cause.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <section className={desktop ? 'desktop-password' : 'workspace-frame max-w-3xl rounded-panel p-5 sm:p-7'} aria-labelledby="admin-security-title">
      <h2 id="admin-security-title" className={desktop ? 'sr-only' : 'workspace-section-title'}>Authentication</h2>
      {!desktop && <p className="mt-1 text-sm">Manage how you sign in to the Admin Portal.</p>}

      {!editing ? <button type="button" onClick={() => routed ? onEdit() : setLocalEditing(true)} disabled={!csrfToken}
        className="mt-6 flex min-h-16 w-full cursor-pointer items-center gap-4 border-t border-(--workspace-divider) pt-5 text-left focus-visible:rounded-control focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-60">
        <span className="workspace-tile grid size-11 shrink-0 place-items-center rounded-xl text-heading">
          <LockKeyhole className="size-5" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1"><span className="block font-semibold text-heading">{desktop ? 'Change password' : 'Password'}</span>
          <span className="mt-0.5 block text-sm text-body">Change your account password.</span></span>
        <ChevronRight className="size-5 shrink-0 text-body" strokeWidth={1.5} aria-hidden="true" />
      </button> : <form onSubmit={submit} aria-busy={pending}
        className="mt-6 space-y-5 border-t border-(--workspace-divider) pt-6">
        <div>
          <h3 className="text-lg font-semibold text-heading">Change password</h3>
          <p className="mt-1 text-sm">Confirm your current password before setting a new one.</p>
        </div>
        <div className="grid max-w-xl gap-5">
          <PasswordField name="currentPassword" label="Current password" value={values.currentPassword}
            autoComplete="current-password" disabled={pending}
            onChange={event => setValues(current => ({ ...current, currentPassword: event.target.value }))} />
          <PasswordField name="password" label="New password" value={values.password}
            autoComplete="new-password" disabled={pending}
            onChange={event => setValues(current => ({ ...current, password: event.target.value }))} />
          <PasswordField name="confirmPassword" label="Confirm new password" value={values.confirmPassword}
            autoComplete="new-password" disabled={pending}
            onChange={event => setValues(current => ({ ...current, confirmPassword: event.target.value }))} />
        </div>
        <p className="max-w-xl text-sm leading-relaxed">{passwordRequirements}</p>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={pending}>{pending ? 'Updating password…' : 'Update password'}</Button>
          <Button variant="outline" onClick={close} disabled={pending}>Cancel</Button>
        </div>
      </form>}
      {!csrfToken && <p role="status" className="mt-4 text-sm">Sign in again to manage your password.</p>}
    </section>
  )
}
