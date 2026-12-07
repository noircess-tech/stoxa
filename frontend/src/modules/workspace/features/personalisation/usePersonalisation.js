import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { applicationRegistry } from '../../applications/application.registry.js'
import { defaultPersonalisation, iconSizes, layouts, themes } from '../../config/workspace.config.js'
import { resolveWorkspaceTheme } from './useResolvedWorkspaceTheme.js'

export const PersonalisationContext = createContext(null)

export function workspacePreferenceKey(organisationId, email) {
  return 'stoxa:workspace:' + JSON.stringify([organisationId, email?.trim().toLowerCase() ?? ''])
}

function oneOf(value, choices, fallback) {
  return choices.includes(value) ? value : fallback
}

function readPreferences(key) {
  if (!key) return { ...defaultPersonalisation }
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (!saved || typeof saved !== 'object') return { ...defaultPersonalisation }
    const knownIds = new Set(applicationRegistry.map(app => app.id))
    return {
      ...defaultPersonalisation,
      layout: oneOf(saved.layout, layouts.map(option => option.value), defaultPersonalisation.layout),
      iconSize: oneOf(saved.iconSize, iconSizes.map(option => option.value), defaultPersonalisation.iconSize),
      theme: oneOf(saved.theme, themes.map(option => option.value),
        saved.theme === 'system' ? resolveWorkspaceTheme('system') : defaultPersonalisation.theme),
      reduceMotion: saved.reduceMotion === true,
      raisedGlass: saved.raisedGlass !== false,
      transparency: saved.transparency !== false,
      displayDensity: oneOf(saved.displayDensity, ['comfortable', 'compact'], 'comfortable'),
      language: oneOf(saved.language, ['en', 'sw'], 'en'),
      timeZone: oneOf(saved.timeZone, ['auto', 'Africa/Nairobi', 'UTC'], 'auto'),
      dateFormat: oneOf(saved.dateFormat, ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'], 'DD/MM/YYYY'),
      timeFormat: oneOf(saved.timeFormat, ['12h', '24h'], '24h'),
      defaultLanding: oneOf(saved.defaultLanding, ['home', 'space', 'last'], 'home'),
      emailNotifications: saved.emailNotifications !== false,
      notificationSounds: saved.notificationSounds !== false,
      highContrast: saved.highContrast === true,
      favourites: Array.isArray(saved.favourites) ? [...new Set(saved.favourites.filter(id => knownIds.has(id)))] : [],
    }
  } catch {
    return { ...defaultPersonalisation }
  }
}

export function readWorkspacePreferences(key) {
  return readPreferences(key)
}

export function readWorkspaceAppearance(key) {
  const preferences = readPreferences(key)
  return {
    theme: resolveWorkspaceTheme(preferences.theme),
    surface: preferences.raisedGlass ? 'glass' : 'flat',
    transparency: preferences.raisedGlass && preferences.transparency ? 'on' : 'off',
    density: preferences.displayDensity,
    contrast: preferences.highContrast ? 'high' : 'normal',
    language: preferences.language,
  }
}

export function readWorkspaceTheme(key) {
  return readWorkspaceAppearance(key).theme
}

export function usePersonalisationState(key, availableIds) {
  const [preferences, setPreferences] = useState(() => readPreferences(key))
  const [saveError, setSaveError] = useState('')
  const current = useRef(preferences)

  function commit(next) {
    if (key) {
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        setSaveError('Your preference could not be saved in this browser. Please try again.')
        return false
      }
    }
    current.current = next
    setPreferences(next)
    setSaveError('')
    return true
  }

  useEffect(() => {
    if (!key) return undefined
    const sync = event => {
      if (event.key !== key) return
      const next = readPreferences(key)
      current.current = next
      setPreferences(next)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [key])

  function setPreference(name, value) {
    if (!(name in defaultPersonalisation)) return false
    return commit({ ...current.current, [name]: value })
  }

  function toggleFavourite(id) {
    if (!availableIds.has(id)) return
    const favourites = current.current.favourites.includes(id)
      ? current.current.favourites.filter(favourite => favourite !== id)
      : [...current.current.favourites, id]
    commit({ ...current.current, favourites })
  }

  function moveFavourite(id, target) {
    const favourites = [...current.current.favourites]
    const from = favourites.indexOf(id)
    const to = typeof target === 'number' ? from + target : favourites.indexOf(target)
    if (from < 0 || to < 0 || to >= favourites.length || from === to) return
    favourites.splice(from, 1)
    favourites.splice(to, 0, id)
    commit({ ...current.current, favourites })
  }

  function resetAppearance() {
    commit({ ...current.current, layout: 'grid', iconSize: 'regular', theme: 'dark',
      reduceMotion: false, raisedGlass: true, transparency: true, displayDensity: 'comfortable',
      highContrast: false })
  }

  function resetPreferences() {
    commit({ ...defaultPersonalisation })
  }

  return { preferences, setPreference, toggleFavourite, moveFavourite, resetAppearance, resetPreferences, saveError }
}

export function usePersonalisation() {
  const value = useContext(PersonalisationContext)
  if (!value) throw new Error('usePersonalisation requires AdaptiveCanvas')
  return value
}
