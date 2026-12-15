import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Persists per-step wizard draft data to localStorage so a user can leave and
 * return without losing progress. Auto-saves on every change and exposes a
 * manual save draft action.
 *
 * @param {string} wizardId      Stable key for this wizard (e.g. 'access-user')
 * @param {string} accountKey    Optional account/organisation scope for the key
 * @param {number} stepCount     Total number of steps
 * @param {Object} initialData   Starting form values
 */
export function useWizardDraft(wizardId, accountKey = '', stepCount, initialData = {}) {
  // wizardId and accountKey are stable per wizard instance, so a plain string
  // is safe to compute during render.
  const storageKey = 'stoxa:wizard:' + wizardId + (accountKey ? ':' + accountKey : '')
  const [data, setData] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}')
      return saved && typeof saved === 'object' ? { ...initialData, ...saved } : { ...initialData }
    } catch {
      return { ...initialData }
    }
  })
  const [saving, setSaving] = useState(false)
  const pending = useRef(null)

  const saveDraft = useCallback((next) => {
    setData(next)
    setSaving(true)
    if (pending.current) clearTimeout(pending.current)
    pending.current = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next))
      } catch {
        // Draft persistence is best-effort; never block the wizard.
      }
      setSaving(false)
    }, 200)
  }, [storageKey])

  const clearDraft = useCallback(() => {
    setData({ ...initialData })
    try {
      localStorage.removeItem(storageKey)
    } catch {
      // Ignore quota/private-mode errors; drafts are best-effort.
    }
    setSaving(false)
  }, [storageKey, initialData])

  const getStepData = useCallback((stepId) => {
    const stepData = data[stepId]
    return stepData && typeof stepData === 'object' ? { ...stepData } : {}
  }, [data])

  const setStepData = useCallback((stepId, values) => {
    setData(prev => {
      const next = { ...prev, [stepId]: { ...(prev[stepId] || {}), ...values } }
      return next
    })
    saveDraft({ ...data, [stepId]: { ...(data[stepId] || {}), ...values } })
  }, [data, saveDraft])

  useEffect(() => {
    return () => {
      if (pending.current) clearTimeout(pending.current)
    }
  }, [])

  return {
    data,
    getStepData,
    setStepData,
    saveDraft,
    clearDraft,
    saving,
    stepCount,
  }
}
