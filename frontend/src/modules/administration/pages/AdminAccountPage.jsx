import { useCallback, useEffect, useRef, useState } from 'react'
import { LogOut, ShieldUser, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import { adminPaths } from '../../../constants/routePaths.js'
import { adminRoleLabels } from '../../../constants/roles.js'
import { useAdminAuth } from '../../admin-authentication/context/AdminAuthContext.jsx'
import PageHeader from '../../workspace/components/PageHeader.jsx'
import ProfileSection from '../account/ProfileSection.jsx'
import SecuritySection from '../account/SecuritySection.jsx'
import PreferencesSection from '../account/PreferencesSection.jsx'
import SignOutDialog from '../account/SignOutDialog.jsx'
import { adminPhotoSource } from '../account/adminPhotoSource.js'
import { getAdminAccount } from '../services/adminAccountApi.js'

const tabs = [
  { id: 'profile', label: 'Profile' },
  { id: 'security', label: 'Security' },
  { id: 'preferences', label: 'Preferences' },
]

export default function AdminAccountPage() {
  const { state, logout, refresh } = useAdminAuth()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [photoRevision, setPhotoRevision] = useState(0)
  const [activeTab, setActiveTab] = useState('profile')
  const [signOutOpen, setSignOutOpen] = useState(false)
  const tabRefs = useRef({})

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

  function handleTabKeys(event, index) {
    let next
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = tabs.length - 1
    else return
    event.preventDefault()
    setActiveTab(tabs[next].id)
    tabRefs.current[tabs[next].id]?.focus()
  }

  const currentProfile = profile ?? state.account
  const fullName = [currentProfile?.firstName, currentProfile?.lastName].filter(Boolean).join(' ')
  const initials = [currentProfile?.firstName?.[0], currentProfile?.lastName?.[0]].filter(Boolean).join('').toUpperCase()

  return (
    <div className="mx-auto max-w-5xl space-y-7 sm:space-y-8">
      <PageHeader title="Account" description="Manage your personal information, security and preferences." />

      {loading && <p role="status" className="text-sm">Loading your account…</p>}
      {error && <div role="alert" className="workspace-frame rounded-panel p-5 text-sm">
        <p>{error}</p>
        <Button variant="text" onClick={() => void load()}>Try again</Button>
      </div>}
      {!currentProfile && !loading && !error && <p role="status" className="workspace-frame rounded-panel p-5 text-sm">
        No administrator account details are available. Try reloading the page.
      </p>}

      {currentProfile && <>
        <section aria-label="Administrator profile summary" className="workspace-frame rounded-panel p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            <span className="workspace-tile grid size-17 shrink-0 place-items-center overflow-hidden rounded-full text-xl font-semibold text-heading sm:size-20">
              {currentProfile.profilePhotoUrl ? <img src={adminPhotoSource(currentProfile, photoRevision)}
                alt={`${fullName || 'Administrator'} profile`} className="size-full object-cover" />
                : initials || <UserRound className="size-8" aria-hidden="true" />}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-xl font-semibold tracking-tight text-heading sm:text-2xl">
                {fullName || 'Administrator'}
              </h2>
              <p className="mt-1 wrap-anywhere text-sm">{currentProfile.username ? `@${currentProfile.username}` : 'Username not set'}</p>
              <p className="mt-2 inline-flex rounded-full border border-(--workspace-line) bg-surface px-3 py-1 text-xs font-medium text-heading">
                {adminRoleLabels[state.role] || 'Administrator'}
              </p>
            </div>
            {state.role === 'SUPER_ADMIN' && <Button to="/admin/account/administrators" variant="outline"
              className="w-full sm:w-auto"><ShieldUser className="size-4" aria-hidden="true" />Manage administrators</Button>}
          </div>
        </section>

        <div className="border-b border-(--workspace-divider)" role="tablist" aria-label="Account sections">
          <div className="flex gap-7 overflow-x-auto sm:gap-10">
            {tabs.map((tab, index) => <button key={tab.id} ref={node => { tabRefs.current[tab.id] = node }}
              id={`admin-account-tab-${tab.id}`} type="button" role="tab"
              aria-selected={activeTab === tab.id} aria-controls={`admin-account-panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1} onKeyDown={event => handleTabKeys(event, index)}
              onClick={() => setActiveTab(tab.id)}
              className={'relative min-h-12 shrink-0 cursor-pointer border-b-2 px-1 pb-3 pt-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ' +
                (activeTab === tab.id ? 'border-heading text-heading' : 'border-transparent text-body hover:text-heading')}>
              {tab.label}
            </button>)}
          </div>
        </div>

        {tabs.map(tab => <div key={tab.id} id={`admin-account-panel-${tab.id}`} role="tabpanel"
          aria-labelledby={`admin-account-tab-${tab.id}`} tabIndex={activeTab === tab.id ? 0 : -1}
          hidden={activeTab !== tab.id}
          className="outline-none focus-visible:rounded-panel focus-visible:outline-2 focus-visible:outline-accent">
          {activeTab === tab.id && tab.id === 'profile' && <ProfileSection profile={currentProfile} adminId={state.adminId}
            role={state.role} csrfToken={state.csrfToken} serviceReady={Boolean(profile && state.csrfToken)}
            verifiedSession={state.status === 'authenticated'} onSaved={saved} />}
          {activeTab === tab.id && tab.id === 'security' && <SecuritySection csrfToken={state.csrfToken} onPasswordChanged={passwordChanged} />}
          {activeTab === tab.id && tab.id === 'preferences' && <PreferencesSection />}
        </div>)}

        <div className="border-t border-(--workspace-divider) pt-6">
          <button type="button" onClick={() => setSignOutOpen(true)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-3 text-sm font-semibold text-red-400 transition-colors hover:bg-red-500/10 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-red-400">
            <LogOut className="size-5" strokeWidth={1.6} aria-hidden="true" />Sign out
          </button>
        </div>
      </>}
      <SignOutDialog open={signOutOpen} onClose={() => setSignOutOpen(false)} onConfirm={confirmSignOut} />
    </div>
  )
}
