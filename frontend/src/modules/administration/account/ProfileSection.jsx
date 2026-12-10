import EmailChangeEditor from './EmailChangeEditor.jsx'
import { useEffect, useRef, useState } from 'react'
import { AtSign, BriefcaseBusiness, Camera, ChevronRight, Mail, Phone, ShieldCheck, UserRound } from 'lucide-react'
import { adminRoleLabels } from '../../../constants/roles.js'
import { usernameHint, validUsername } from '../../authentication/validation/usernameSchema.js'
import { saveAdminProfile, uploadAdminProfilePhoto } from '../services/adminAccountApi.js'
import ProfilePhotoEditor from './ProfilePhotoEditor.jsx'
import { useProtectedImage } from '../../../mobile/native/useProtectedImage.js'
import { isNative } from '../../../mobile/platform.js'
import { adminPhotoSource } from './adminPhotoSource.js'

function Row({ icon: Icon, label, value, description, onClick, expanded }) {
  return <button type="button" onClick={onClick} aria-expanded={expanded} aria-controls="admin-profile-editor"
    className="flex min-h-18 w-full items-center gap-4 border-b border-(--workspace-divider) py-4 text-left last:border-b-0 focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-heading) hover:bg-(--workspace-hover)">
    <span className="workspace-tile grid size-11 shrink-0 place-items-center rounded-xl text-heading"><Icon aria-hidden="true" className="size-5" strokeWidth={1.7} /></span>
    <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-heading">{label}</span>
      <span className="mt-0.5 block truncate text-sm text-body">{value || 'Not added'}</span>
      {description && <span className="mt-0.5 block text-xs text-body">{description}</span>}</span>
    <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-body" />
  </button>
}

function Field({ label, name, value, onChange, disabled, autoComplete }) {
  return <label className="grid gap-2 text-sm font-medium text-heading">{label}
    <input name={name} value={value ?? ''} onChange={event => onChange(current => ({ ...current, [name]: event.target.value }))}
      autoComplete={autoComplete} maxLength={name === 'username' ? 30 : name === 'phoneNumber' ? 30 : 100}
      required={name !== 'jobTitle'} disabled={disabled}
      className="min-h-11 w-full rounded-xl border border-(--workspace-line) bg-(--color-surface) px-3 text-heading outline-none focus:border-(--color-heading)" />
  </label>
}

export default function ProfileSection({ profile, adminId, role, csrfToken, serviceReady, verifiedSession, onSaved, sections = ['personal', 'contact', 'admin'], organisationProfile = false,
  saveProfileRequest = saveAdminProfile, uploadPhotoRequest = uploadAdminProfilePhoto, removePhotoRequest, photoReady = true, routed = false, selectedEditor = null, onEditorChange }) {
  const [localEditor, setLocalEditor] = useState(null)
  const editor = routed ? selectedEditor : localEditor
  const setEditor = routed ? onEditorChange : setLocalEditor
  const [draft, setDraft] = useState(() => ({ firstName: profile?.firstName ?? '', lastName: profile?.lastName ?? '', username: profile?.username ?? '', phoneNumber: profile?.phoneNumber ?? '', jobTitle: profile?.jobTitle ?? '' }))
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [photoRevision, setPhotoRevision] = useState(0)
  const [confirmRemoval, setConfirmRemoval] = useState(false)
  const editorRef = useRef(null)

  useEffect(() => { if (editor) editorRef.current?.focus() }, [editor])
  const nativePhoto = useProtectedImage(organisationProfile && editor === 'photo' ? profile?.profilePhotoUrl : null, profile?.publicId || profile?.email)
  if (!profile) return null

  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(' ') || (organisationProfile ? 'Account' : 'Administrator')
  const hasPhoto = Boolean(profile.profilePhotoUrl)
  const photoUrl = organisationProfile && isNative ? nativePhoto : adminPhotoSource(profile, photoRevision)
  const verified = verifiedSession || profile.emailVerifiedAt || profile.emailVerified === true
  const verification = verified ? 'Verified' : 'Verification status unavailable'
  const status = typeof profile.status === 'string'
    ? profile.status.replaceAll('_', ' ').toLowerCase().replace(/^./, letter => letter.toUpperCase()) : 'Unavailable'

  function openEditor(name) {
    if (pending) return
    setConfirmRemoval(false)
    setEditor(name)
    setError('')
    setMessage('')
    setDraft({ firstName: profile.firstName ?? '', lastName: profile.lastName ?? '', username: profile.username ?? '',
      phoneNumber: profile.phoneNumber ?? '', jobTitle: profile.jobTitle ?? '' })
  }

  async function save(event) {
    event.preventDefault()
    const values = {
      firstName: draft.firstName?.trim() ?? profile.firstName ?? '',
      lastName: draft.lastName?.trim() ?? profile.lastName ?? '',
      username: draft.username?.trim().toLowerCase() ?? profile.username ?? '',
      phoneNumber: draft.phoneNumber?.trim() ?? profile.phoneNumber ?? '',
      jobTitle: draft.jobTitle?.trim() ?? profile.jobTitle ?? '',
    }
    if (!values.firstName || !values.lastName) { setError('Enter your first and last name.'); return }
    if (!validUsername(values.username)) { setError(usernameHint); return }
    if (!/^\+?[\d ()-]{7,30}$/.test(values.phoneNumber)) { setError('Enter a valid phone number.'); return }
    setPending(true)
    setError('')
    try {
      const next = await saveProfileRequest(values, csrfToken)
      await onSaved(next)
      setEditor(null)
      setMessage('Profile updated.')
    } catch (cause) {
      setError(cause.code === 'USERNAME_ALREADY_REGISTERED' ? 'That username is already in use. Choose another.' : cause.message)
    } finally { setPending(false) }
  }

  async function uploadPhoto(file) {
    setPending(true)
    setError('')
    try {
      const next = await uploadPhotoRequest(file, csrfToken)
      await onSaved(next, { photoUpdated: true })
      setPhotoRevision(Date.now())
      setEditor(null)
      setMessage('Profile picture updated.')
    } catch (cause) { setError(cause.message) }
    finally { setPending(false) }
  }

  async function removePhoto() {
    if (!removePhotoRequest || pending) return
    setPending(true)
    setError('')
    try {
      const next = await removePhotoRequest(csrfToken)
      await onSaved(next, { photoUpdated: true })
      setPhotoRevision(Date.now())
      setConfirmRemoval(false)
      setEditor(null)
      setMessage('Profile picture removed.')
    } catch (cause) { setError(cause.message) }
    finally { setPending(false) }
  }

  return <section className="space-y-6" aria-label={organisationProfile ? 'Profile details' : 'Administrator profile details'}>
    {(!routed || !editor) && sections.includes('personal') && <div className="workspace-frame rounded-panel p-5 sm:p-7">
      <h2 id="admin-profile-title" className="text-base font-semibold text-heading">Personal information</h2>
      <div className="mt-3">
        <Row icon={UserRound} label="Full name" value={fullName} onClick={() => openEditor('name')} expanded={editor === 'name'} />
        <Row icon={AtSign} label="Username" value={profile.username ? `@${profile.username}` : ''} onClick={() => openEditor('username')} expanded={editor === 'username'} />
        <Row icon={Camera} label="Profile picture" value={hasPhoto ? 'Picture added' : 'Add a picture'} onClick={() => openEditor('photo')} expanded={editor === 'photo'} />
        <Row icon={BriefcaseBusiness} label="Job title" value={profile.jobTitle} onClick={() => openEditor('jobTitle')} expanded={editor === 'jobTitle'} />
      </div>
    </div>}

    {(!routed || !editor) && sections.includes('contact') && <div className="workspace-frame rounded-panel p-5 sm:p-7">
      <h3 className="text-base font-semibold text-heading">Contact information</h3>
      <div className="mt-3">
        <Row icon={Mail} label="Email address" value={profile.email} description={verification} onClick={() => openEditor('email')} expanded={editor === 'email'} />
        <Row icon={Phone} label="Phone number" value={profile.phoneNumber} onClick={() => openEditor('phoneNumber')} expanded={editor === 'phoneNumber'} />
      </div>
    </div>}

    {editor && <div ref={editorRef} tabIndex={-1} id="admin-profile-editor" className="workspace-frame scroll-mt-24 rounded-panel p-5 outline-none sm:p-7" aria-labelledby="admin-profile-edit-title">
      <div className="flex items-start justify-between gap-4">
        <h3 id="admin-profile-edit-title" className="text-lg font-semibold text-heading">{({ name: 'Edit full name', username: 'Change username', photo: 'Profile picture', jobTitle: 'Edit job title', email: 'Change email address', phoneNumber: 'Edit phone number' })[editor]}</h3>
        <button type="button" onClick={() => { if (!pending) setEditor(null) }} disabled={pending} className="min-h-11 rounded-lg px-3 text-sm font-medium text-heading hover:bg-(--workspace-hover)">Close</button>
      </div>
      {editor === 'email' ? <EmailChangeEditor email={profile.email} csrfToken={csrfToken} ready={serviceReady} organisationProfile={organisationProfile} /> : editor === 'photo' ? <><ProfilePhotoEditor currentUrl={photoUrl} initials={[profile.firstName?.[0], profile.lastName?.[0]].filter(Boolean).join('').toUpperCase()}
        disabled={!serviceReady || !photoReady || pending} pending={pending} onUpload={uploadPhoto} onError={setError}
        removable={Boolean(removePhotoRequest)} />
        {hasPhoto && removePhotoRequest && <div className="mt-4 space-y-3">
          {confirmRemoval && <p className="text-sm text-body">Remove your current profile picture?</p>}
          <div className="flex flex-wrap gap-3">
            {confirmRemoval && <button type="button" disabled={pending} onClick={() => setConfirmRemoval(false)}
              className="workspace-button-secondary rounded-xl border px-4 py-2 text-sm">Cancel</button>}
            <button type="button" disabled={!serviceReady || !photoReady || pending}
              onClick={() => confirmRemoval ? void removePhoto() : setConfirmRemoval(true)}
              className="rounded-xl border border-red-500/30 px-4 py-2 text-sm font-medium text-red-500 disabled:opacity-50">Remove current photo</button>
          </div>
        </div>}
      </> : <form onSubmit={save} className="mt-5 space-y-4" aria-busy={pending}>
        {editor === 'name' ? <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" name="firstName" value={draft.firstName} onChange={setDraft} disabled={pending} autoComplete="given-name" />
          <Field label="Last name" name="lastName" value={draft.lastName} onChange={setDraft} disabled={pending} autoComplete="family-name" />
        </div> : <Field label={({ username: 'Username', phoneNumber: 'Phone number', jobTitle: 'Job title' })[editor]} name={editor}
          value={draft[editor]} onChange={setDraft} disabled={pending} autoComplete={({ username: 'username', phoneNumber: 'tel', jobTitle: 'organization-title' })[editor]} />}
        {editor === 'username' && <p className="text-xs text-body">{usernameHint} Availability is confirmed when you save.</p>}
        <button type="submit" disabled={!serviceReady || pending} className="workspace-button-primary inline-flex min-h-11 items-center justify-center rounded-xl border px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-heading) disabled:opacity-50">{pending ? 'Saving…' : 'Save changes'}</button>
        {!serviceReady && <p className="text-sm text-body">Account updates are unavailable until your session loads.</p>}
      </form>}
      {error && <p role="alert" className="mt-4 text-sm text-red-400">{error}</p>}
    </div>}

    {sections.includes('admin') && <div className="workspace-frame rounded-panel p-5 sm:p-7">
      <h3 className="flex items-center gap-2 text-base font-semibold text-heading"><ShieldCheck className="size-5" strokeWidth={1.7} aria-hidden="true" />Administrator information</h3>
      <dl className="mt-5 divide-y divide-(--workspace-divider) text-sm">
        {[['Administrator ID', profile.adminId ?? adminId], ['Assigned role', adminRoleLabels[role] ?? role], ['Account status', status]].map(([label, value]) =>
          <div key={label} className="flex flex-wrap justify-between gap-2 py-3 first:pt-0 last:pb-0"><dt className="text-body">{label}</dt><dd className="wrap-anywhere font-medium text-heading">{value || 'Unavailable'}</dd></div>)}
      </dl>
    </div>}
    {message && <p role="status" className="text-sm text-heading">{message}</p>}
  </section>
}
