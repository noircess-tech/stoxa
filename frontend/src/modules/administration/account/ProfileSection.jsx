import { useState } from 'react'
import { Camera, UserRound } from 'lucide-react'
import Button from '../../../components/ui/Button.jsx'
import Input from '../../../components/ui/Input.jsx'
import { adminRoleLabels } from '../../../constants/roles.js'
import { usernameHint, validUsername } from '../../authentication/validation/usernameSchema.js'
import { saveAdminProfile, uploadAdminProfilePhoto } from '../services/adminAccountApi.js'

const editableFields = [
  { name: 'firstName', label: 'First name', autoComplete: 'given-name' },
  { name: 'lastName', label: 'Last name', autoComplete: 'family-name' },
  { name: 'username', label: 'Username', autoComplete: 'username' },
  { name: 'phoneNumber', label: 'Phone number', autoComplete: 'tel' },
  { name: 'jobTitle', label: 'Job title', autoComplete: 'organization-title', optional: true },
]

function initialValues(profile) {
  return Object.fromEntries(editableFields.map(({ name }) => [name, profile?.[name] ?? '']))
}

function validate(values) {
  if (!values.firstName.trim()) return 'Enter your first name.'
  if (!values.lastName.trim()) return 'Enter your last name.'
  if (!validUsername(values.username)) return usernameHint
  const phone = values.phoneNumber.trim()
  if (!/^\+?[\d ()-]+$/.test(phone) || phone.replace(/\D/g, '').length < 7 || phone.replace(/\D/g, '').length > 15) {
    return 'Enter a valid phone number.'
  }
  return null
}

export default function ProfileSection({ profile, adminId, role, csrfToken, serviceReady, onSaved }) {
  const [editing, setEditing] = useState(false)
  const [values, setValues] = useState(() => initialValues(profile))
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [photoPending, setPhotoPending] = useState(false)

  async function save(event) {
    event.preventDefault()
    const validation = validate(values)
    if (validation) { setMessage(validation); return }
    setPending(true)
    setMessage('')
    try {
      const next = await saveAdminProfile({
        firstName: values.firstName.trim(), lastName: values.lastName.trim(),
        username: values.username.trim().toLowerCase(), phoneNumber: values.phoneNumber.trim(),
        jobTitle: values.jobTitle.trim(),
      }, csrfToken)
      onSaved(next)
      setValues(initialValues(next))
      setEditing(false)
      setMessage('Profile saved.')
    } catch (error) {
      setMessage(error.code === 'USERNAME_ALREADY_REGISTERED'
        ? 'That username is taken. Choose another one.' : error.message)
    } finally {
      setPending(false)
    }
  }

  async function uploadPhoto(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setMessage('Choose a JPG, PNG or WebP photo smaller than 2 MB.')
      return
    }
    setPhotoPending(true)
    setMessage('')
    try {
      onSaved(await uploadAdminProfilePhoto(file, csrfToken))
      setMessage('Profile photo updated.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setPhotoPending(false)
    }
  }

  if (!profile) return null
  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(' ')
  const initials = [profile.firstName?.[0], profile.lastName?.[0]].filter(Boolean).join('').toUpperCase()
  const fields = [
    ['Admin ID', adminId], ['Role', adminRoleLabels[role] ?? role], ['Status', profile.status?.replaceAll('_', ' ').toLowerCase()],
    ['Username', profile.username], ['Email', profile.email],
    ['Phone', profile.phoneNumber], ['Job title', profile.jobTitle],
  ].filter(([, value]) => typeof value === 'string' && value.trim())

  return (
    <section className="workspace-frame rounded-panel p-5 sm:p-7" aria-labelledby="admin-profile-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="admin-profile-title" className="workspace-section-title">Profile</h2>
          <p className="mt-1 text-sm">Your identity in the STOXA Admin Portal.</p>
        </div>
        {serviceReady && <Button variant="outline" onClick={() => { setValues(initialValues(profile)); setEditing(value => !value); setMessage('') }}>
          {editing ? 'Cancel' : 'Edit profile'}
        </Button>}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <div className="workspace-tile grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl text-xl font-semibold text-heading">
          {profile.profilePhotoUrl ? <img src={profile.profilePhotoUrl} alt={`${fullName || 'Admin'} profile`} className="size-full object-cover" />
            : initials || <UserRound aria-hidden="true" className="size-8" />}
        </div>
        <div className="min-w-0">
          <p className="text-lg font-semibold text-heading">{fullName || profile.username || 'Administrator'}</p>
          <p className="wrap-anywhere text-sm">{profile.email}</p>
          {serviceReady && <label className="mt-2 inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-heading hover:underline">
            <Camera aria-hidden="true" className="size-4" />{photoPending ? 'Uploading…' : 'Change photo'}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={photoPending}
              onChange={uploadPhoto} aria-label="Upload profile photo" />
          </label>}
        </div>
      </div>

      {editing ? <form onSubmit={save} className="mt-6 grid gap-4 sm:grid-cols-2" aria-busy={pending}>
        {editableFields.map(field => <label key={field.name} className="grid gap-2 text-sm font-medium text-heading">
          {field.label}{field.optional && <span className="font-normal text-body">Optional</span>}
          <Input name={field.name} value={values[field.name]} autoComplete={field.autoComplete}
            maxLength={field.name === 'username' ? 30 : 120} required={!field.optional} disabled={pending}
            onChange={event => setValues(current => ({ ...current, [field.name]: event.target.value }))} />
        </label>)}
        <p className="sm:col-span-2 text-xs">Your verified email and Admin ID cannot be changed here.</p>
        <div className="sm:col-span-2"><Button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save profile'}</Button></div>
      </form> : <dl className="mt-6 grid gap-x-8 gap-y-4 border-t border-(--workspace-divider) pt-6 sm:grid-cols-2">
        {fields.map(([label, value]) => <div key={label} className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-[.12em]">{label}</dt>
          <dd className="mt-1 wrap-anywhere text-sm font-medium text-heading">{value}</dd>
        </div>)}
      </dl>}
      {message && <p role="status" className="mt-4 text-sm text-heading">{message}</p>}
    </section>
  )
}
