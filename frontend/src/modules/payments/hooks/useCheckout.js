import { useEffect, useRef, useState } from 'react'
import { getPaymentQuote, PaymentRequestError, startPayment } from '../services/paymentApi.js'

const initialState = { submitting: false, unconfirmed: false, error: '', code: '' }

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

export function useCheckout(organisationId, planCode, billingCycle, csrfToken) {
  const [state, setState] = useState(initialState)
  const [quoteResult, setQuoteResult] = useState(null)
  const [refresh, setRefresh] = useState(0)
  const inFlight = useRef(false)
  const unresolvedRequest = useRef(null)
  const currentQuote = quoteResult?.organisationId === organisationId && quoteResult?.planCode === planCode &&
    quoteResult?.billingCycle === billingCycle && quoteResult?.refresh === refresh ? quoteResult : null

  useEffect(() => {
    if (!organisationId || !planCode || !billingCycle || savedPaymentId(organisationId)) return
    const controller = new AbortController()
    const key = { organisationId, planCode, billingCycle, refresh }
    getPaymentQuote(organisationId, planCode, billingCycle, controller.signal).then(
      quote => {
        if (!controller.signal.aborted) setQuoteResult({ ...key, quote })
      },
      error => {
        if (!controller.signal.aborted) setQuoteResult({
          ...key,
          error: error instanceof PaymentRequestError ? error.message : 'We couldn’t load payment options. Try again.',
          signInRequired: error.status === 401 || error.status === 403,
        })
      },
    )
    return () => controller.abort()
  }, [organisationId, planCode, billingCycle, refresh])

  function refreshQuote() {
    setState(initialState)
    setRefresh(count => count + 1)
  }

  async function pay(details) {
    if (inFlight.current || !csrfToken) return null
    const existingPaymentId = savedPaymentId(organisationId)
    if (existingPaymentId) return { paymentId: existingPaymentId }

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
      return payment
    } catch (error) {
      const unconfirmed = !(error instanceof PaymentRequestError) || error.unconfirmed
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

  return {
    ...state,
    quote: currentQuote?.quote,
    loadingQuote: !currentQuote,
    quoteError: currentQuote?.error,
    signInRequired: currentQuote?.signInRequired,
    pay,
    refreshQuote,
  }
}
