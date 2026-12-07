import { useCallback, useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ShieldUser } from 'lucide-react'
import Button from '../../../components/ui/Button.jsx'
import { useAdminAuth } from '../../admin-authentication/context/AdminAuthContext.jsx'
import PageHeader from '../../workspace/components/PageHeader.jsx'
import ProfileSection from '../account/ProfileSection.jsx'
import SecuritySection from '../account/SecuritySection.jsx'
import PreferencesSection from '../account/PreferencesSection.jsx'
import { getAdminAccount } from '../services/adminAccountApi.js'

export default function AdminAccountPage() {
  const { state, logout, refresh } = useAdminAuth()
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const reduceMotion = useReducedMotion()

  const load = useCallback(async (signal) => {
    setLoading(true)
    setError('')
    try {
      setProfile(await getAdminAccount(signal))
    } catch (cause) {
      if (!signal?.aborted) setError(cause.message)
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    if (state.status === 'authenticated') {
      getAdminAccount(controller.signal).then(result => {
        if (!controller.signal.aborted) { setProfile(result); setLoading(false) }
      }).catch(cause => {
        if (!controller.signal.aborted) { setError(cause.message); setLoading(false) }
      })
    }
    return () => controller.abort()
  }, [state.status])

  async function saved(next) {
    setProfile(next)
    await refresh()
  }

  const currentProfile = profile ?? state.account
  return (
    <div className="space-y-7">
      <PageHeader title="Account" description="Your administrator identity, security and workspace preferences." />
      {state.role === 'SUPER_ADMIN' && <div className="workspace-frame flex flex-wrap items-center justify-between gap-4 rounded-panel p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="workspace-tile grid size-11 place-items-center rounded-xl text-heading"><ShieldUser className="size-5" aria-hidden="true" /></div>
          <div><h2 className="font-semibold text-heading">Administrators</h2><p className="text-sm">Invite and manage platform administrators.</p></div>
        </div>
        <Button to="/admin/account/administrators" variant="outline">Manage administrators</Button>
      </div>}
      {loading && <p role="status" className="text-sm">Loading your account…</p>}
      {error && <div role="alert" className="workspace-frame rounded-panel p-5 text-sm">
        <p>{error}</p><Button variant="text" onClick={() => load()}>Try again</Button>
      </div>}
      {currentProfile && <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }} className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
        <ProfileSection profile={currentProfile} adminId={state.adminId} role={state.role} csrfToken={state.csrfToken}
          serviceReady={Boolean(profile && state.csrfToken)} onSaved={saved} />
        <div className="space-y-6">
          <SecuritySection csrfToken={state.csrfToken} sessionExpiresAt={state.sessionExpiresAt} onSignOut={logout} />
          <PreferencesSection />
        </div>
      </motion.div>}
      {!currentProfile && !loading && !error && <p role="status">No admin account details are available.</p>}
    </div>
  )
}
