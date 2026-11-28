import { useRef, useState } from 'react'
import { startPayment } from '../services/paymentApi.js'

function attemptStorageKey(organisationId) {
  return `stoxa:payment:${organisationId}`
}

export function savedPaymentId(organisationId) {
  try {
    return sessionStorage.getItem(attemptStorageKey(organisationId))
  } catch {
    return null
  }
}

export function clearSavedPayment(organisationId, paymentId) {
  try {
    if (savedPaymentId(organisationId) === paymentId) {
      sessionStorage.removeItem(attemptStorageKey(organisationId))
    }
  } catch {
    // The status page still works when browser storage is unavailable.
  }
}

export function useCheckout(organisationId, csrfToken) {
  const [state, setState] = useState({ submitting: false, unconfirmed: false, error: '', code: '' })
  const inFlight = useRef(false)
  const unresolvedRequest = useRef(null)

  async function pay(details) {
    if (inFlight.current || !csrfToken) return null
    const existingPaymentId = savedPaymentId(organisationId)
    if (existingPaymentId) return existingPaymentId

    const retrying = Boolean(unresolvedRequest.current)
    inFlight.current = true
    setState({ submitting: true, unconfirmed: retrying, error: '', code: '' })
    try {
      const request = unresolvedRequest.current ?? { ...details, idempotencyKey: crypto.randomUUID() }
      unresolvedRequest.current = request
      const payment = await startPayment(organisationId, request, csrfToken)
      try {
        sessionStorage.setItem(attemptStorageKey(organisationId), payment.paymentId)
      } catch {
        // The status URL carries the payment reference without storing credentials.
      }
      unresolvedRequest.current = null
      return payment.paymentId
    } catch (error) {
      const unconfirmed = retrying || Boolean(error.unconfirmed)
      if (!unconfirmed) unresolvedRequest.current = null
      setState({
        submitting: false, unconfirmed,
        error: error.message || 'We couldn’t start payment. Try again.',
        code: unconfirmed ? '' : error.code ?? '',
      })
      return null
    } finally {
      inFlight.current = false
    }
  }

  return { ...state, pay }
}
