import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, ChevronRight, Clock3, IdCard, LockKeyhole, LogOut, Mail, Phone, Settings2, ShieldCheck, ShieldUser, SlidersHorizontal, UserRound } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import { adminPaths } from '../../../constants/routePaths.js'
import { adminRoleLabels } from '../../../constants/roles.js'
import { useAdminAuth } from '../../admin-authentication/context/AdminAuthContext.jsx'
import PageHeader from '../../workspace/components/PageHeader.jsx'
import ProfileSection from '../account/ProfileSection.jsx'
import SecuritySection from '../account/SecuritySection.jsx'
import SignOutDialog from '../account/SignOutDialog.jsx'
import { adminPhotoSource } from '../account/adminPhotoSource.js'
import { getAdminAccount, removeAdminProfilePhoto } from '../services/adminAccountApi.js'
import { usePersonalisation } from '../../workspace/features/personalisation/usePersonalisation.js'
import { useWorkspaceText } from '../../workspace/i18n/useWorkspaceText.js'
import { formatPersonalDate } from '../../workspace/utils/formatPersonalDate.js'

const sectionTitles = {
  profile: 'profile',
  information: 'accountInformation',
  security: 'security',
  access: 'administratorAccess',
}

function AccountRow({ icon: Icon, label, value, to }) {
  const content = <>
    <span className="workspace-tile grid size-10 shrink-0 place-items-center rounded-xl text-heading" aria-hidden="true">
      <Icon className="size-5" strokeWidth={1.6} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-medium text-heading">{label}</span>
      {value && <span className="mt-0.5 block truncate text-sm text-body">{value}</span>}
    </span>
    <ChevronRight className="size-4 shrink-0 text-body" aria-hidden="true" />
  </>
  const className = 'flex min-h-17 w-full items-center gap-3 border-b border-(--workspace-divider) px-1 py-3 text-left last:border-b-0 hover:bg-(--workspace-hover) focus-visible:rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
  return <Link to={to} className={className}>{content}</Link>
}

function AccountGroup({ title, children }) {
  return <section className="workspace-frame rounded-panel px-5 py-5 sm:px-7" aria-label={title}>
    <h2 className="mb-2 text-base font-semibold text-heading">{title}</h2>
    <div>{children}</div>
  </section>
}

export default function AdminAccountPage() {
  const { preferences } = usePersonalisation()
  const t = useWorkspaceText()
  const { state, logout, refresh } = useAdminAuth()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [photoRevision, setPhotoRevision] = useState(0)
  const location = useLocation()
  const base = adminPaths.account
  const [routeSection, field] = location.pathname.slice(base.length).split('/').filter(Boolean)
  const section = routeSection === 'memberships' ? 'access' : routeSection || null
  const setSection = next => navigate(next ? base + '/' + next : base)
  const fields = { name: 'name', username: 'username', photo: 'photo', 'job-title': 'jobTitle', email: 'email', phone: 'phoneNumber' }
  const editorRoutes = { name: 'profile/name', username: 'profile/username', photo: 'profile/photo', jobTitle: 'profile/job-title', email: 'information/email', phoneNumber: 'information/phone' }
  const editor = section === 'profile' && ['name', 'username', 'photo', 'job-title'].includes(field) || section === 'information' && ['email', 'phone'].includes(field) ? fields[field] : null
  const changeEditor = next => navigate(next ? base + '/' + editorRoutes[next] : base + '/' + section)
  const [signOutOpen, setSignOutOpen] = useState(false)

  const load = useCallback(async signal => {
    setLoading(true)
    setError('')
    try {
      const result = await getAdminAccount(signal)
      if (!signal?.aborted) setProfile(result)
    } catch (cause) {
      if (!signal?.aborted) setError(cause.message)
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (state.status !== 'authenticated') return undefined
    const controller = new AbortController()
    getAdminAccount(controller.signal).then(result => {
      if (!controller.signal.aborted) { setProfile(result); setLoading(false) }
    }).catch(cause => {
      if (!controller.signal.aborted) { setError(cause.message); setLoading(false) }
    })
    return () => controller.abort()
  }, [state.status])

  async function saved(next, options) {
    setProfile(next)
    if (options?.photoUpdated) setPhotoRevision(Date.now())
    await refresh()
  }

  async function confirmSignOut() {
    const result = await logout()
    if (result?.ok) navigate(adminPaths.login, { replace: true })
    return result
  }

  async function passwordChanged() {
    const result = await logout()
    if (result?.ok) navigate(adminPaths.login, { replace: true })
    else window.location.replace(adminPaths.login)
  }

  const currentProfile = profile ?? state.account

  const fullName = [currentProfile?.firstName, currentProfile?.lastName].filter(Boolean).join(' ') || 'Administrator'
  const initials = [currentProfile?.firstName?.[0], currentProfile?.lastName?.[0]].filter(Boolean).join('').toUpperCase()
  const roleName = adminRoleLabels[state.role] || state.role || 'Administrator'
  const photoUrl = currentProfile?.profilePhotoUrl ? adminPhotoSource(currentProfile, photoRevision) : null

  if ((section === 'profile' || section === 'information') && field && !editor) return <Navigate replace to={base + '/' + section} />
  if (section === 'identity') return <Navigate replace to={base + (field === 'identity' ? '/information' : '/access')} />
  const title = editor ? ({ name: 'editName', username: 'editUsername', photo: 'profilePicture', jobTitle: 'editJobTitle', email: 'emailAddress', phoneNumber: 'editPhone' })[editor] : field === 'password' ? 'changePassword' : sectionTitles[section] || 'account'
  return <div className="mx-auto w-full max-w-4xl space-y-6 pb-4 sm:space-y-7">
    <PageHeader title={t(title)}>
      {section ? <button type="button" onClick={() => field ? navigate(base + '/' + section) : setSection(null)} aria-label={t('backToAccount')}
        className="workspace-button-secondary inline-flex min-h-11 items-center gap-2 rounded-control border px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
        <ArrowLeft className="size-4" aria-hidden="true" />{t('backToAccount')}
      </button> : <Link to="/admin/account/settings" aria-label={t('settings')} title={t('settings')}
        className="workspace-button-secondary grid size-11 place-items-center rounded-control border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
        <Settings2 className="size-5" strokeWidth={1.6} aria-hidden="true" />
      </Link>}
    </PageHeader>

    {loading && <p role="status" className="text-sm">Loading your account…</p>}
    {error && <div role="alert" className="workspace-frame rounded-panel p-5 text-sm">
      <p>{error}</p><Button variant="text" onClick={() => void load()}>Try again</Button>
    </div>}
    {!currentProfile && !loading && !error && <p role="status" className="workspace-frame rounded-panel p-5 text-sm">
      No administrator account details are available. Try reloading the page.
    </p>}

    {currentProfile && !section && <>
      <section aria-label={t('profile')} className="pt-1 text-center">
        <span className="workspace-tile mx-auto grid size-24 place-items-center overflow-hidden rounded-full text-2xl font-semibold text-heading sm:size-28">
          {photoUrl ? <img src={photoUrl} alt={fullName + ' profile'} className="size-full object-cover" />
            : initials || <UserRound className="size-9" aria-hidden="true" />}
        </span>
        <h2 className="mt-4 text-2xl font-semibold tracking-tight text-heading">{fullName}</h2>
        <p className="mt-1 text-sm text-body">{currentProfile.username ? '@' + currentProfile.username : t('usernameNotSet')}</p>
        <button type="button" onClick={() => setSection('profile')}
          className="workspace-button-secondary mt-4 inline-flex min-h-10 items-center justify-center rounded-control border px-5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          {t('editProfile')}
        </button>
      </section>

      <section aria-label={t('administrationIdentity')} className="workspace-frame rounded-panel px-5 py-4 sm:px-6">
        <div className="flex items-center gap-4">
          <span className="workspace-tile grid size-12 shrink-0 place-items-center rounded-xl text-heading" aria-hidden="true">
            <ShieldUser className="size-6" strokeWidth={1.5} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-heading">STOXA Administration</span>
            <span className="mt-0.5 block text-sm text-body">{roleName}</span>
          </span>
          <button type="button" onClick={() => setSection('access')} aria-label={t('viewAccess')}
            className="grid size-11 shrink-0 place-items-center rounded-control hover:bg-(--workspace-hover) focus-visible:outline-2 focus-visible:outline-accent">
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      </section>

      <AccountGroup title={t('personalAccount')}>
        <AccountRow icon={UserRound} label={t('profile')} value={t('nameUsernamePhoto')} to={base + '/profile'} />
        <AccountRow icon={IdCard} label={t('accountInformation')} value={t('emailAndPhone')} to={base + '/information'} />
        <div className="grid gap-1 border-b border-(--workspace-divider) px-1 py-3 text-sm sm:grid-cols-2">
          <span className="flex min-w-0 items-center gap-2 text-body"><Mail className="size-4 shrink-0" aria-hidden="true" />{t('email')}</span>
          <span className="wrap-anywhere text-heading">{currentProfile.email || t('notAvailable')}</span>
        </div>
        <div className="grid gap-1 border-b border-(--workspace-divider) px-1 py-3 text-sm sm:grid-cols-2">
          <span className="flex min-w-0 items-center gap-2 text-body"><Phone className="size-4 shrink-0" aria-hidden="true" />{t('phone')}</span>
          <span className="text-heading">{currentProfile.phoneNumber || t('notAdded')}</span>
        </div>
        <AccountRow icon={LockKeyhole} label={t('security')} value={t('passwordAndSession')} to={base + '/security'} />
      </AccountGroup>

      <AccountGroup title={t('administration')}>
        <AccountRow icon={ShieldCheck} label={t('administratorAccess')} value={roleName} to={base + '/access'} />
        {state.role === 'SUPER_ADMIN' && <AccountRow icon={ShieldUser} label={t('manageAdministrators')} to={adminPaths.administrators} />}
      </AccountGroup>

      <AccountGroup title={t('yourExperience')}>
        <AccountRow icon={SlidersHorizontal} label={t('preferences')} to="/admin/account/preferences" />
        <AccountRow icon={Settings2} label={t('settings')} to="/admin/account/settings" />
      </AccountGroup>
    </>}

    {currentProfile && !loading && section === 'profile' && <ProfileSection key={location.pathname} profile={currentProfile} adminId={state.adminId}
      role={state.role} csrfToken={state.csrfToken} serviceReady={Boolean(profile && state.csrfToken)}
      verifiedSession={state.status === 'authenticated'} onSaved={saved} sections={['personal']}
      routed selectedEditor={editor} onEditorChange={changeEditor} removePhotoRequest={removeAdminProfilePhoto} />}

    {currentProfile && !loading && section === 'information' && <ProfileSection key={location.pathname} profile={currentProfile} adminId={state.adminId}
      role={state.role} csrfToken={state.csrfToken} serviceReady={Boolean(profile && state.csrfToken)}
      verifiedSession={state.status === 'authenticated'} onSaved={saved} sections={['contact']}
      routed selectedEditor={editor} onEditorChange={changeEditor} />}

    {currentProfile && section === 'security' && <div className="space-y-5">
      <SecuritySection key={location.pathname} csrfToken={state.csrfToken} onPasswordChanged={passwordChanged}
        routed editingPage={field === 'password'} onEdit={() => navigate(base + '/security/password')} onCancel={() => navigate(base + '/security')} />
      {field !== 'password' && <section className="workspace-frame rounded-panel p-5 sm:p-7" aria-label={t('currentSession')}>
        <h2 className="flex items-center gap-2 text-base font-semibold text-heading"><Clock3 className="size-5" strokeWidth={1.6} aria-hidden="true" />{t('currentSession')}</h2>
        <p className="mt-2 text-sm">{state.sessionExpiresAt
          ? 'This sign-in is scheduled to expire ' + formatPersonalDate(state.sessionExpiresAt, preferences, { includeTime: true }) + '.'
          : t('currentDevice')}</p>
      </section>}
    </div>}

    {currentProfile && section === 'access' && <div className="space-y-5">
      <ProfileSection profile={currentProfile} adminId={state.adminId} role={state.role}
        csrfToken={state.csrfToken} serviceReady={Boolean(profile && state.csrfToken)}
        verifiedSession={state.status === 'authenticated'} onSaved={saved} sections={['admin']} />
      {Array.isArray(state.permissions) && state.permissions.length > 0 && <section className="workspace-frame rounded-panel p-5 sm:p-7" aria-label="Assigned permissions">
        <h2 className="text-base font-semibold text-heading">Assigned permissions</h2>
        <ul className="mt-4 space-y-2 text-sm text-body">
          {state.permissions.filter(permission => typeof permission === 'string').map(permission => <li key={permission} className="font-medium text-heading">{permission}</li>)}
        </ul>
      </section>}
    </div>}

    {currentProfile && !section && <div className="border-t border-(--workspace-divider) pt-6">
      <button type="button" onClick={() => setSignOutOpen(true)}
        className="inline-flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-3 text-sm font-semibold text-red-400 transition-colors hover:bg-red-500/10 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-red-400">
        <LogOut className="size-5" strokeWidth={1.6} aria-hidden="true" />{t('signOut')}
      </button>
    </div>}
    <SignOutDialog open={signOutOpen} onClose={() => setSignOutOpen(false)} onConfirm={confirmSignOut} />
  </div>
}
