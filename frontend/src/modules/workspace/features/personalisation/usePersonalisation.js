import { createContext, useContext, useEffect, useState } from 'react'
import { applicationRegistry } from '../../applications/application.registry.js'
import { defaultPersonalisation, iconSizes, layouts, themes } from '../../config/workspace.config.js'
import { resolveWorkspaceTheme } from './useResolvedWorkspaceTheme.js'

export const PersonalisationContext = createContext(null)

export function workspacePreferenceKey(organisationId, email) {
  return 'stoxa:workspace:' + JSON.stringify([organisationId, email?.trim().toLowerCase() ?? ''])
}

export function readWorkspaceTheme(key) {
  return resolveWorkspaceTheme(readPreferences(key).theme)
}

function readPreferences(key) {
  if (!key) return defaultPersonalisation
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (!saved || typeof saved !== 'object') return defaultPersonalisation
    const knownIds = new Set(applicationRegistry.map(app => app.id))
    return {
      layout: layouts.some(option => option.value === saved.layout) ? saved.layout : defaultPersonalisation.layout,
      iconSize: iconSizes.some(option => option.value === saved.iconSize) ? saved.iconSize : defaultPersonalisation.iconSize,
      theme: themes.some(option => option.value === saved.theme) ? saved.theme : defaultPersonalisation.theme,
      reduceMotion: saved.reduceMotion === true,
      favourites: Array.isArray(saved.favourites) ? [...new Set(saved.favourites.filter(id => knownIds.has(id)))] : [],
    }
  } catch {
    return defaultPersonalisation
  }
}

export function usePersonalisationState(key, availableIds) {
  const accessKey = [...availableIds].sort().join('|')
  const [previousAccess, setPreviousAccess] = useState(accessKey)
  const [preferences, setPreferences] = useState(() => {
    const saved = readPreferences(key)
    return { ...saved, favourites: saved.favourites.filter(id => availableIds.has(id)) }
  })
  if (previousAccess !== accessKey) {
    setPreviousAccess(accessKey)
    setPreferences({ ...preferences, favourites: preferences.favourites.filter(id => availableIds.has(id)) })
  }
  useEffect(() => {
    if (!key) return
    try {
      localStorage.setItem(key, JSON.stringify(preferences))
    } catch {
      // Preferences remain available for this visit when storage is blocked.
    }
  }, [key, preferences])

  function setPreference(name, value) {
    setPreferences(current => ({ ...current, [name]: value }))
  }

  function toggleFavourite(id) {
    if (!availableIds.has(id)) return
    setPreferences(current => ({
      ...current,
      favourites: current.favourites.includes(id)
        ? current.favourites.filter(favourite => favourite !== id)
        : [...current.favourites, id],
    }))
  }

  function moveFavourite(id, target) {
    setPreferences(current => {
      const favourites = [...current.favourites]
      const from = favourites.indexOf(id)
      const to = typeof target === 'number' ? from + target : favourites.indexOf(target)
      if (from < 0 || to < 0 || to >= favourites.length || from === to) return current
      favourites.splice(from, 1)
      favourites.splice(to, 0, id)
      return { ...current, favourites }
    })
  }

  function resetAppearance() {
    setPreferences(current => ({ ...defaultPersonalisation, favourites: current.favourites }))
  }

  return { preferences, setPreference, toggleFavourite, moveFavourite, resetAppearance }
}

export function usePersonalisation() {
  const value = useContext(PersonalisationContext)
  if (!value) throw new Error('usePersonalisation requires AdaptiveCanvas')
  return value
}
