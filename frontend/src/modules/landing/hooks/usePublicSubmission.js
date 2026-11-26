import { useRef, useState } from 'react'
import { postJson } from '../../../services/apiClient.js'

export function usePublicSubmission(endpoint) {
  const pending = useRef(false)
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState(null)

  async function submit(form, values) {
    if (pending.current) return false
    pending.current = true
    setSubmitting(true)
    setStatus(null)

    try {
      const response = await postJson(`/api/public/${endpoint}`, values, { credentials: 'omit' })
      const result = await response.json()

      if (response.status === 400 && typeof result?.error === 'string' && result.error.trim()) {
        setStatus({ error: result.error })
        return false
      }
      if (!response.ok || result?.status !== 'received') throw new Error('Submission failed')

      form.reset()
      setStatus({ received: true })
      return true
    } catch {
      setStatus({ error: 'We couldn’t submit the form. Please try again.' })
      return false
    } finally {
      pending.current = false
      setSubmitting(false)
    }
  }

  return { submit, submitting, status }
}
