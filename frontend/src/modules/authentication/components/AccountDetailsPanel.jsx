import { useState } from 'react'
import { accountFields } from '../../../../../shared/onboarding/registration.mjs'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import { useAuth } from '../../../context/AuthContext.jsx'
import { validateAccountProfile } from '../validation/registerSchema.js'
import { maximumUsernameLength, usernameHint } from '../validation/usernameSchema.js'
import PhoneInput from './PhoneInput.jsx'

const profileFields = [
  ...accountFields
    .filter(({ name }) => ['firstName', 'lastName', 'phoneNumber'].includes(name))
    .map(field => field.name === 'phoneNumber' ? { ...field, inputComponent: PhoneInput } : field),
  { name: 'username', label: 'Username', maxLength: maximumUsernameLength, autoComplete: 'username', hint: usernameHint,
    inputProps: { autoCapitalize: 'none', spellCheck: false } },
]

export default function AccountDetailsPanel({ onUseDifferentEmail, initialEditing = false, className = 'mt-5' }) {
  const { state: { account, emailVerified, csrfToken }, updateAccountDetails } = useAuth()
  const [editing, setEditing] = useState(initialEditing)
  const [saving, setSaving] = useState(false)
  const canSave = emailVerified && Boolean(csrfToken)
  const name = [account.firstName, account.lastName].filter(Boolean).join(' ')

  async function save(values) {
    setSaving(true)
    try {
      const errors = await updateAccountDetails(values)
      if (!Object.keys(errors).length) setEditing(false)
      return errors
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card surface="inset" className={className}>
      <div className="mb-2 flex justify-end">
        <Button variant="text" className="text-xs sm:text-sm" disabled={saving} onClick={() => setEditing(value => !value)}>
          {editing ? 'Cancel edit' : 'Edit details'}
        </Button>
      </div>
      {editing && canSave ? (
        <>
          <p className="wrap-anywhere text-sm"><span className="font-semibold">Verified email</span> · {account.email}</p>
          <RegistrationForm fields={profileFields} initialValues={account} validate={validateAccountProfile}
            onSubmit={save} submitLabel="Save changes" pendingLabel="Saving…" />
        </>
      ) : (
        <>
          <dl className="grid gap-3 text-sm">
            {account.publicId && <div><dt>Account ID</dt><dd className="wrap-anywhere font-mono font-semibold text-heading">{account.publicId}</dd></div>}
            {name && <div><dt>Name</dt><dd className="font-semibold text-heading">{name}</dd></div>}
            {account.username && <div><dt>Username</dt><dd className="wrap-anywhere font-semibold text-heading">{account.username}</dd></div>}
            <div><dt>Email</dt><dd className="wrap-anywhere font-semibold text-heading">{account.email}</dd></div>
            {account.phoneNumber && <div><dt>Phone</dt><dd className="font-semibold text-heading">{account.phoneNumber}</dd></div>}
          </dl>
          {editing && (
            <div className="mt-4 space-y-2 border-t border-accent/30 pt-3">
              <p className="text-sm">Verify your email before saving changes to your account details.</p>
              {!emailVerified && <Button variant="text" onClick={onUseDifferentEmail}>Use a different email</Button>}
            </div>
          )}
        </>
      )}
    </Card>
  )
}
