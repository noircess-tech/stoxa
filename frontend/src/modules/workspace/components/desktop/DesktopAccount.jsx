import { useCallback, useId, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AtSign, Building2, Camera, Ellipsis, IdCard, LogOut, Mail, Phone, ShieldCheck, SlidersHorizontal, UserRound } from 'lucide-react'
import Modal from '../../../../components/ui/Modal.jsx'
import ProfilePhotoEditor from '../../../administration/account/ProfilePhotoEditor.jsx'
import { usernameHint, validUsername } from '../../../authentication/validation/usernameSchema.js'
import { useWorkspaceText } from '../../i18n/useWorkspaceText.js'
import DesktopAvatar from './DesktopAvatar.jsx'
import DesktopPreferences from './DesktopPreferences.jsx'

const tabs = [
  { id: 'profile', Icon: UserRound },
  { id: 'memberships', Icon: Building2 },
  { id: 'security', Icon: ShieldCheck },
  { id: 'preferences', Icon: SlidersHorizontal },
]

const fields = {
  firstName: { label: 'firstName', autoComplete: 'given-name', length: 100 },
  lastName: { label: 'lastName', autoComplete: 'family-name', length: 100 },
  username: { label: 'username', autoComplete: 'username', length: 30 },
  phoneNumber: { label: 'phoneNumber', autoComplete: 'tel', length: 30, type: 'tel' },
  jobTitle: { label: 'jobTitle', autoComplete: 'organization-title', length: 100 },
}
const editors = { name: ['firstName', 'lastName'], username: ['username'], phoneNumber: ['phoneNumber'], jobTitle: ['jobTitle'] }

export function AccountValue({ icon: Icon, label, value, status, onEdit }) {
  const t = useWorkspaceText()
  return <div className="desktop-account-row">
    <Icon size={19} strokeWidth={1.65} aria-hidden="true" />
    <div>
      <dt>{label}</dt>
      <dd>{value || t('notAdded')}{status && <small>{status}</small>}</dd>
    </div>
    {onEdit && <button type="button" className="desktop-button desktop-text-button" onClick={onEdit}
      aria-label={t('edit') + ' ' + label}>{t('edit')}</button>}
  </div>
}

function ProfileEditor({ editor, open, profile, onClose, onSave, photo }) {
  const t = useWorkspaceText()
  const firstInput = useRef(null)
  const [values, setValues] = useState(() => Object.fromEntries(Object.keys(fields).map(key => [key, profile[key] ?? ''])))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [pendingRemoval, setPendingRemoval] = useState(false)
  const showPhotoError = useCallback(message => setErrors({ form: message }), [])
  const visibleFields = editor === 'photo' ? [] : [...new Set([
    ...editors[editor],
    ...['firstName', 'lastName', 'username', 'phoneNumber'].filter(field => !profile[field]),
  ])]
  const title = t(({ name: 'editName', username: 'editUsername', phoneNumber: 'editPhone', jobTitle: 'editJobTitle', photo: 'profilePicture' })[editor])
  const dismiss = () => { if (!saving) onClose() }

  async function save(event) {
    event.preventDefault()
    if (saving) return
    const next = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]))
    next.username = next.username.toLowerCase()
    if (!validUsername(next.username)) {
      setErrors({ username: usernameHint })
      return
    }
    setSaving(true)
    setErrors({})
    try {
      const result = await onSave(next)
      if (!Object.keys(result).length) onClose(t('profileSaved'))
      else setErrors(result)
    } catch (error) {
      setErrors({ form: error.message })
    } finally {
      setSaving(false)
    }
  }

  async function changePhoto(operation, message) {
    if (saving) return
    setSaving(true)
    setErrors({})
    try {
      await operation()
      onClose(t(message))
    } catch (error) {
      setErrors({ form: error.message })
    } finally {
      setSaving(false)
    }
  }

  const error = errors.form || visibleFields.map(field => errors[field]).find(Boolean) || Object.values(errors)[0]

  return <Modal open={open} title={title} onClose={dismiss} className="workspace-dialog desktop-account-dialog"
    initialFocusRef={editor === 'photo' ? undefined : firstInput}>
    {editor === 'photo' ? <div aria-busy={saving}>
      {pendingRemoval ? <p>{t('removePhotoConfirmation')}</p>
        : <ProfilePhotoEditor desktop currentUrl={profile.photoUrl} initials={profile.initials} pending={saving} disabled={saving}
          onUpload={file => changePhoto(() => photo.upload(file), 'photoSaved')} onError={showPhotoError} />}
      {error && <p role="alert" className="mt-4 text-sm text-red-500">{error}</p>}
      <div className="desktop-dialog-actions">
        <button type="button" className="desktop-button" disabled={saving}
          onClick={() => pendingRemoval ? setPendingRemoval(false) : dismiss()}>{t('cancel')}</button>
        {profile.photoUrl && photo.remove && <button type="button" className="desktop-button desktop-danger"
          disabled={saving} onClick={() => pendingRemoval ? changePhoto(photo.remove, 'photoRemoved') : setPendingRemoval(true)}>
          {t('removePhoto')}
        </button>}
      </div>
    </div> : <form onSubmit={save} aria-busy={saving}>
      <div className="grid gap-4">
        {visibleFields.map((field, index) => {
          const config = fields[field]
          return <label className="desktop-edit-field" key={field}>
            <span>{t(config.label)}</span>
            <input ref={index === 0 ? firstInput : undefined} className="desktop-field" name={field}
              type={config.type ?? 'text'} autoComplete={config.autoComplete} maxLength={config.length}
              required={field !== 'jobTitle'} value={values[field]} disabled={saving}
              aria-invalid={Boolean(errors[field])} onChange={event => setValues(current => ({ ...current, [field]: event.target.value }))} />
          </label>
        })}
      </div>
      {editor === 'username' && <p className="mt-3 text-xs">{usernameHint}</p>}
      {error && <p role="alert" className="mt-4 text-sm text-red-500">{error}</p>}
      <div className="desktop-dialog-actions">
        <button type="button" className="desktop-button" onClick={dismiss} disabled={saving}>{t('cancel')}</button>
        <button type="submit" className="desktop-button desktop-primary" disabled={saving}>{t(saving ? 'saving' : 'saveChanges')}</button>
      </div>
    </form>}
  </Modal>
}

export default function DesktopAccount({
  profile, memberships, security, shortcuts, onSave, photo, signOutDialog, preferencesPath, settingsPath, status,
}) {
  const t = useWorkspaceText()
  const [params, setParams] = useSearchParams()
  const [editor, setEditor] = useState(null)
  const editorSequence = useRef(0)
  const [shortcut, setShortcut] = useState(null)
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const tabsRef = useRef(null)
  const menu = useRef(null)
  const editReturn = useRef(null)
  const id = useId()
  const current = tabs.find(tab => tab.id === params.get('tab'))?.id ?? 'profile'

  function activate(tab) {
    if (current === tab) return
    const next = new URLSearchParams(params)
    if (tab === 'profile') next.delete('tab')
    else next.set('tab', tab)
    setParams(next, { preventScrollReset: true })
  }

  function keyTabs(event) {
    const index = tabs.findIndex(tab => tab.id === current)
    const nextIndex = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key]
    if (nextIndex === undefined) return
    event.preventDefault()
    activate(tabs[nextIndex].id)
    tabsRef.current.querySelectorAll('[role="tab"]')[nextIndex].focus()
  }

  function openEditor(field, event) {
    editReturn.current = event.currentTarget
    setNotice('')
    setEditor({ field, open: true, id: ++editorSequence.current })
  }

  function closeEditor(message) {
    setEditor(previous => previous ? { ...previous, open: false } : previous)
    if (message) setNotice(message)
    requestAnimationFrame(() => editReturn.current?.focus({ preventScroll: true }))
  }

  function closeMenu() {
    menu.current.querySelector('summary').focus()
    menu.current.open = false
  }

  return <div className="desktop-account">
    <header className="desktop-account-title">
      <h1>{t('account')}</h1>
      <details ref={menu} className="desktop-disclosure"
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false }}
        onKeyDown={event => {
          if (event.key === 'Escape' && menu.current.open) { event.stopPropagation(); closeMenu() }
        }}>
        <summary className="desktop-button desktop-icon-button" aria-label={t('accountActions')}>
          <Ellipsis size={21} aria-hidden="true" />
        </summary>
        <div className="desktop-disclosure-panel desktop-actions-panel">
          <button type="button" onClick={() => { closeMenu(); activate('preferences') }}>
            <SlidersHorizontal size={17} strokeWidth={1.7} aria-hidden="true" />{t('preferences')}
          </button>
          {signOutDialog && <button type="button" className="desktop-danger" onClick={() => { closeMenu(); setSignOutOpen(true) }}>
            <LogOut size={17} strokeWidth={1.7} aria-hidden="true" />{t('signOut')}
          </button>}
        </div>
      </details>
    </header>

    {status}
    {profile && <>
      <section className="desktop-profile-header" aria-label={t('profile')}>
        <DesktopAvatar large name={profile.name} src={profile.photoUrl} />
        <div className="desktop-profile-info">
          <div className="desktop-profile-primary">
            <h2>{profile.username ? '@' + profile.username : profile.name}</h2>
            {onSave && <button type="button" className="desktop-button" onClick={event => {
              activate('profile')
              openEditor('name', event)
            }}>{t('editProfile')}</button>}
            <button type="button" className="desktop-button desktop-icon-button"
              aria-label={t('preferences')} title={t('preferences')} onClick={() => activate('preferences')}>
              <SlidersHorizontal size={18} strokeWidth={1.7} aria-hidden="true" />
            </button>
          </div>
          {profile.username && <p className="desktop-profile-name">{profile.name}</p>}
          <p>{profile.context}</p>
        </div>
      </section>
      <ul className="desktop-identity-shortcuts">
        {shortcuts.map(({ label, value, Icon }) => <li key={label}>
          <button type="button" aria-haspopup="dialog" onClick={() => setShortcut({ label, value })}>
            <span className="desktop-identity-icon"><Icon size={22} strokeWidth={1.6} aria-hidden="true" /></span>
            {t(label)}
          </button>
        </li>)}
      </ul>
    </>}

    <div className="desktop-account-tabs" role="tablist" aria-label={t('account')} ref={tabsRef} onKeyDown={keyTabs}>
      {tabs.map(({ id: tab, Icon }) => <button type="button" key={tab} role="tab" id={id + '-' + tab}
        aria-selected={current === tab} aria-controls={id + '-panel'} tabIndex={current === tab ? 0 : -1} onClick={() => activate(tab)}>
        <Icon size={17} strokeWidth={1.65} aria-hidden="true" />{t(tab)}
      </button>)}
    </div>

    {notice && <p className="desktop-account-notice" role="status">{notice}</p>}
    <section className="desktop-account-panel" id={id + '-panel'} role="tabpanel" aria-labelledby={id + '-' + current} tabIndex={0}>
      <div key={current} className="desktop-tab-content">
        {current === 'profile' && profile && <dl>
          <AccountValue icon={Camera} label={t('profilePicture')} value={profile.photoUrl ? t('photoAdded') : t('notAdded')}
            onEdit={photo ? event => openEditor('photo', event) : undefined} />
          <AccountValue icon={UserRound} label={t('fullName')} value={profile.name}
            onEdit={onSave ? event => openEditor('name', event) : undefined} />
          <AccountValue icon={AtSign} label={t('username')} value={profile.username ? '@' + profile.username : undefined}
            onEdit={onSave ? event => openEditor('username', event) : undefined} />
          <AccountValue icon={Mail} label={t('emailAddress')} value={profile.email} status={profile.emailVerified ? t('verified') : undefined} />
          <AccountValue icon={Phone} label={t('phoneNumber')} value={profile.phoneNumber}
            onEdit={onSave ? event => openEditor('phoneNumber', event) : undefined} />
          <AccountValue icon={IdCard} label={t('accountId')} value={profile.publicId} />
          {Object.hasOwn(profile, 'jobTitle') && <AccountValue icon={Building2} label={t('jobTitle')} value={profile.jobTitle}
            onEdit={onSave ? event => openEditor('jobTitle', event) : undefined} />}
        </dl>}
        {current === 'memberships' && memberships}
        {current === 'security' && <>
          <h3 className="desktop-section-heading">{t('passwordSecurity')}</h3>
          {security}
          {signOutDialog && <button type="button" className="desktop-button desktop-danger mt-5" onClick={() => setSignOutOpen(true)}>
            <LogOut size={17} strokeWidth={1.65} aria-hidden="true" />{t('signOut')}
          </button>}
        </>}
        {current === 'preferences' && <>
          <DesktopPreferences />
          <div className="mt-6 flex flex-wrap gap-3">
            <Link className="desktop-button" to={preferencesPath}>{t('morePreferences')}</Link>
            <Link className="desktop-button" to={settingsPath}>{t('settings')}</Link>
          </div>
        </>}
      </div>
    </section>
    {editor && <ProfileEditor key={editor.id} editor={editor.field} open={editor.open} profile={profile}
      onClose={closeEditor} onSave={onSave} photo={photo} />}
    <Modal open={Boolean(shortcut)} title={shortcut ? t(shortcut.label) : ''} onClose={() => setShortcut(null)}
      className="workspace-dialog desktop-account-dialog">
      {shortcut && <p className="wrap-anywhere text-sm">{shortcut.value || t('notAvailable')}</p>}
    </Modal>
    {signOutDialog?.({ open: signOutOpen, onClose: () => setSignOutOpen(false) })}
  </div>
}
