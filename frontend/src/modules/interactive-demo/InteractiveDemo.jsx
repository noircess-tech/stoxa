import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { publicPaths } from '../../constants/routePaths.js'
import { WorkspaceProvider } from '../workspace/context/WorkspaceContext.jsx'
import OrganisationWorkspace from '../workspace/workspace.routes.jsx'
import DemoControls from './DemoControls.jsx'
import { defaultPerspective, demoCatalogue, demoPerspective, initialRecords } from './demoData.js'

const idleDuration = 20 * 60 * 1000
const maxCreatedRecords = 40

function initialSession() {
  return { perspective: { ...defaultPerspective }, changes: {} }
}

function sessionRecords(session) {
  const industry = session.perspective.industry
  return session.changes[industry] ?? initialRecords(industry)
}

export default function InteractiveDemo() {
  const navigate = useNavigate()
  const [session, setSession] = useState(initialSession)
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState('')
  const records = sessionRecords(session)
  const view = demoPerspective(session.perspective, records)

  useEffect(() => {
    let timeout
    function touch() {
      clearTimeout(timeout)
      timeout = setTimeout(() => {
        setSession(initialSession())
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
    setSession(initialSession())
    setVersion(current => current + 1)
    setNotice('Demo restored.')
    navigate(publicPaths.demo, { replace: true })
  }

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
    <WorkspaceProvider key={version} workspace={view.workspace} account={view.account} demo={demo}>
      <OrganisationWorkspace demo toolbar={
        <DemoControls perspective={session.perspective} onChange={changePerspective} onReset={reset} notice={notice} />
      } />
    </WorkspaceProvider>
  )
}
