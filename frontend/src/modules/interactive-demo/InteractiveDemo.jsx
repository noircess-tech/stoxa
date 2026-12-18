import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { publicPaths } from '../../constants/routePaths.js'
import { AuthContext } from '../../context/AuthContext.jsx'
import { WorkspaceProvider } from '../workspace/context/WorkspaceContext.jsx'
import OrganisationWorkspace from '../workspace/workspace.routes.jsx'
import { resetDemoDb } from './demoAccessStore.js'
import DemoControls from './DemoControls.jsx'
import { DEMO_SESSION_STORAGE_KEY } from './demoMode.js'
import { defaultPerspective, demoCatalogue, demoPerspective, initialRecords } from './demoData.js'

const idleDuration = 20 * 60 * 1000
const maxCreatedRecords = 40

function initialSession() {
  return { perspective: { ...defaultPerspective }, changes: {} }
}

function loadDemoSession() {
  if (typeof sessionStorage === 'undefined') return initialSession()
  try {
    const raw = sessionStorage.getItem(DEMO_SESSION_STORAGE_KEY)
    if (!raw) return initialSession()
    const parsed = JSON.parse(raw)
    if (!parsed?.perspective) return initialSession()
    return {
      perspective: { ...defaultPerspective, ...parsed.perspective },
      changes: parsed.changes && typeof parsed.changes === 'object' ? parsed.changes : {},
    }
  } catch {
    return initialSession()
  }
}

function saveDemoSession(session) {
  if (typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Ignore quota errors in constrained environments.
  }
}

function sessionRecords(session) {
  const industry = session.perspective.industry
  return session.changes[industry] ?? initialRecords(industry)
}

export default function InteractiveDemo() {
  const navigate = useNavigate()
  const [session, setSession] = useState(loadDemoSession)
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState('')
  const records = sessionRecords(session)
  const view = demoPerspective(session.perspective, records)

  useEffect(() => {
    saveDemoSession(session)
  }, [session])

  useEffect(() => {
    let timeout
    function touch() {
      clearTimeout(timeout)
      timeout = setTimeout(() => {
        const fresh = initialSession()
        saveDemoSession(fresh)
        resetDemoDb()
        setSession(fresh)
        setVersion(current => current + 1)
        setNotice('Demo reset after inactivity.')
        navigate(publicPaths.demo, { replace: true })
      }, idleDuration)
    }
    touch()
    window.addEventListener('pointerdown', touch)
    window.addEventListener('keydown', touch)
    window.addEventListener('wheel', touch, { passive: true })
    return () => {
      clearTimeout(timeout)
      window.removeEventListener('pointerdown', touch)
      window.removeEventListener('keydown', touch)
      window.removeEventListener('wheel', touch)
    }
  }, [navigate])

  function changePerspective(key, value) {
    setSession(current => ({ ...current, perspective: { ...current.perspective, [key]: value } }))
    setNotice('')
  }

  function reset() {
    const fresh = initialSession()
    saveDemoSession(fresh)
    resetDemoDb()
    setSession(fresh)
    setVersion(current => current + 1)
    setNotice('Demo restored.')
    navigate(publicPaths.demo, { replace: true })
  }

  const demoAuthValue = useMemo(
    () => ({
      state: {
        account: {
          ...view.account,
          email: `${view.account.firstName.toLowerCase()}.${view.account.lastName.toLowerCase()}@mwangaza-demo.stoxa.app`,
          username: `${view.account.firstName.toLowerCase()}.${view.account.lastName.toLowerCase()}`,
        },
        accountKey: view.account,
        challenge: null,
        emailVerified: true,
        csrfToken: 'demo-csrf-token',
        signInSession: { accessMode: 'DEMO' },
        sessionExpiresAt: Date.now() + idleDuration,
        resumePending: false,
        signedOut: false,
        signedOutReason: null,
      },
      signOut: async () => ({}),
      createAccount: async () => ({}),
      signIn: async () => ({}),
      verifyEmail: async () => ({}),
      updateAccountDetails: async () => ({}),
      changeProfilePhoto: async () => ({}),
      removeProfilePhoto: async () => ({}),
      restoreSignIn: () => {},
      finishResume: () => {},
      clearSignIn: () => true,
      updateSession: () => true,
    }),
    [view.account]
  )

  function updateRecords(operation) {
    setSession(current => {
      const records = sessionRecords(current)
      const currentView = demoPerspective(current.perspective, records)
      const next = operation(records, currentView)
      if (!next) return current
      return { ...current, changes: { ...current.changes, [current.perspective.industry]: next } }
    })
  }

  function saveRecord({ id, applicationId, title, description }) {
    const nextId = id ?? crypto.randomUUID()
    updateRecords((records, current) => {
      if (!current.canEdit || !current.applicationIds.includes(applicationId)) return null
      const values = { title: title.trim().slice(0, 100), description: description.trim().slice(0, 400) }
      if (!values.title) return null
      if (id) {
        if (!current.visibleRecords.some(record => record.id === id && record.applicationId === applicationId && record.status !== 'Approved')) return null
        return records.map(record => record.id === id ? { ...record, ...values } : record)
      }
      if (records.filter(record => record.userCreated).length >= maxCreatedRecords) return null
      return [...records, { ...values, id: nextId, applicationId, branch: current.branch, status: 'Draft',
        category: 'Sample record', reference: 'SAMPLE-' + nextId.slice(0, 6).toUpperCase(), userCreated: true }]
    })
  }

  function approveRecord(id) {
    updateRecords((records, current) => {
      if (!current.canApprove || !current.visibleRecords.some(record => record.id === id && record.status === 'Awaiting approval')) return null
      return records.map(record => record.id === id ? { ...record, status: 'Approved' } : record)
    })
  }

  function submitRecord(id) {
    updateRecords((records, current) => {
      if (!current.canEdit || !current.visibleRecords.some(record => record.id === id && record.status === 'Draft')) return null
      return records.map(record => record.id === id ? { ...record, status: 'Awaiting approval' } : record)
    })
  }

  const demo = {
    records: view.visibleRecords, canEdit: view.canEdit, canApprove: view.canApprove, saveRecord, approveRecord, submitRecord,
    canCreate: records.filter(record => record.userCreated).length < maxCreatedRecords,
    plan: view.plan, catalogue: demoCatalogue, branches: view.branches, scopedBranches: view.scopedBranches,
  }

  return (
    <AuthContext.Provider value={demoAuthValue}>
      <WorkspaceProvider key={version} workspace={view.workspace} account={view.account} demo={demo}>
        <OrganisationWorkspace demo toolbar={
          <DemoControls perspective={session.perspective} onChange={changePerspective} onReset={reset} notice={notice} />
        } />
      </WorkspaceProvider>
    </AuthContext.Provider>
  )
}
