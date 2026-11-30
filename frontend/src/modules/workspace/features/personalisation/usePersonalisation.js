import { createContext, useContext, useEffect, useState } from 'react'
import { applicationRegistry } from '../../applications/application.registry.js'
import { backgrounds, defaultPersonalisation, iconSizes, layouts } from '../../config/workspace.config.js'

export const PersonalisationContext = createContext(null)

function readPreferences(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (!saved || typeof saved !== 'object') return defaultPersonalisation
    const knownIds = new Set(applicationRegistry.map(app => app.id))
    return {
      layout: layouts.some(option => option.value === saved.layout) ? saved.layout : defaultPersonalisation.layout,
      iconSize: iconSizes.some(option => option.value === saved.iconSize) ? saved.iconSize : defaultPersonalisation.iconSize,
      background: backgrounds.some(option => option.value === saved.background) ? saved.background : defaultPersonalisation.background,
      ambient: saved.ambient === true,
      favourites: Array.isArray(saved.favourites) ? [...new Set(saved.favourites.filter(id => knownIds.has(id)))] : [],
    }
  } catch {
    return defaultPersonalisation
  }
}

export function usePersonalisationState(key) {
  const [preferences, setPreferences] = useState(() => readPreferences(key))
  useEffect(() => {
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
    setPreferences(current => ({
      ...current,
      favourites: current.favourites.includes(id)
        ? current.favourites.filter(favourite => favourite !== id)
        : [...current.favourites, id],
    }))
  }

  function resetAppearance() {
    setPreferences(current => ({ ...defaultPersonalisation, favourites: current.favourites }))
  }

  return { preferences, setPreference, toggleFavourite, resetAppearance }
}

export function usePersonalisation() {
  const value = useContext(PersonalisationContext)
  if (!value) throw new Error('usePersonalisation requires AdaptiveCanvas')
  return value
}
