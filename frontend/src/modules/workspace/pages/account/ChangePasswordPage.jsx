import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import Button from '../../../../components/ui/Button.jsx'
import Input from '../../../../components/ui/Input.jsx'
import { PageHeader } from '../../components/PageHeader.jsx'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { useWorkspaceText } from '../../i18n/useWorkspaceText.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'
import { validatePassword, passwordRequirements } from '../../../authentication/validation/passwordSchema.js'
import { changePassword } from '../../services/accountApi.js'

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

export default function ChangePasswordPage() {
  const t = useWorkspaceText()
  const path = useWorkspaceNavigation()
  const navigate = useNavigate()
  const { demo } = useWorkspace()
  const [values, setValues] = useState({ currentPassword: '', password: '', confirmPassword: '' })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  function close() {
    setValues({ currentPassword: '', password: '', confirmPassword: '' })
    setError('')
    navigate(path('account/security'))
  }

  async function submit(event) {
    event.preventDefault()
    if (!values.currentPassword) { setError('Enter your current password.'); return }
    const errors = validatePassword(values)
    if (Object.keys(errors).length) { setError(Object.values(errors)[0]); return }
    setPending(true)
    setError('')
    try {
      await changePassword({ currentPassword: values.currentPassword, password: values.password })
      setValues({ currentPassword: '', password: '', confirmPassword: '' })
      navigate(path('account/security'))
    } catch (cause) {
      setError(cause.code === 'CURRENT_PASSWORD_INVALID'
        ? 'The current password is incorrect.' : cause.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 pb-8">
      <PageHeader
        title={t('changePassword')}
        description="Confirm your current password before setting a new one."
      />
      {demo && <p className="py-3 text-sm text-body">Password changes are available in an authenticated account.</p>}
      {!demo && (
        <section className="workspace-frame rounded-panel p-5 sm:p-7" aria-labelledby="change-password-title">
          <h2 id="change-password-title" className="workspace-section-title">Authentication</h2>
          <p className="mt-1 text-sm">Confirm your current password before setting a new one.</p>
          <form onSubmit={submit} aria-busy={pending}
            className="mt-6 space-y-5 border-t border-(--workspace-divider) pt-6">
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
              <Button variant="outline" onClick={close} disabled={pending}>{t('cancel')}</Button>
            </div>
          </form>
        </section>
      )}
    </div>
  )
}
