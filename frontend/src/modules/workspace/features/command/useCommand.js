import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { workspaceDockDestinations } from '../../config/navigation.config.js'
import { useApplicationAccess } from '../../hooks/useApplicationAccess.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { useDesktopWorkspace } from '../../layouts/useDesktopWorkspace.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'

export function useCommand() {
  const [query, setQuery] = useState('')
  const [selection, setSelection] = useState(0)
  const { demo, setPanel, workspace } = useWorkspace()
  const desktop = useDesktopWorkspace()
  const resources = workspace.access?.resources
  const navigate = useNavigate()
  const path = useWorkspaceNavigation()
  const applications = useApplicationAccess()
  const search = query.trim().toLowerCase()
  const records = search && demo ? demo.records.flatMap(record => {
    const app = applications.find(item => item.canOpen && item.id === record.applicationId)
    return app ? [{ path: app.path + '?record=' + encodeURIComponent(record.id), label: record.title,
      description: app.name + ' · ' + record.reference, icon: app.icon, type: app.type }] : []
  }) : []
  const entries = [
    ...workspaceDockDestinations.filter(item => !desktop || demo ||
      (item.id !== 'space' || resources?.spaces === true) && (item.id !== 'work' || resources?.work === true)),
    ...applications.filter(app => app.canOpen && app.id !== 'account').map(app => ({ ...app, label: app.name })),
    ...records,
  ]
  const results = entries.filter(({ label, description }) => (label + ' ' + description).toLowerCase().includes(search))
  const active = results.length ? Math.min(selection, results.length - 1) : -1

  function updateQuery(value) {
    setQuery(value)
    setSelection(0)
  }

  function choose(entry) {
    if (!entry) return
    setPanel(null)
    navigate(path(entry.path))
  }

  function onSearchKey(event) {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault()
      choose(results[active])
    }
    if (results.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      const offset = event.key === 'ArrowDown' ? 1 : -1
      setSelection((active + offset + results.length) % results.length)
    }
  }

  return { query, updateQuery, results, active, choose, onSearchKey }
}
