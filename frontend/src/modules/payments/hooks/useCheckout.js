import { useEffect, useRef, useState } from 'react'
import { getOrganisationOnboarding } from '../../organisation-onboarding/services/organisationApi.js'
import { parseComplimentaryActivation } from '../../subscriptions/services/subscriptionLifecycle.js'
import { canRetryPayment, getPaymentQuote, getPaymentStatus, latestPaymentId, PaymentRequestError, startPayment } from '../services/paymentApi.js'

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

function pendingRequest(organisationId, previousPaymentId) {
  const key = attemptStorageKey(organisationId) + ':initialization:' + (previousPaymentId ?? 'first')
  try {
    const existing = sessionStorage.getItem(key)
    if (existing && /^[a-f0-9-]{36}$/i.test(existing)) return existing
    const id = crypto.randomUUID()
    sessionStorage.setItem(key, id)
    return id
  } catch {
    return crypto.randomUUID()
  }
}

function clearPendingRequest(organisationId, previousPaymentId) {
  try {
    sessionStorage.removeItem(attemptStorageKey(organisationId) + ':initialization:' + (previousPaymentId ?? 'first'))
  } catch {
    // A preserved key can safely be reused for this intent.
  }
}

export function useCheckout(organisationId, planCode, billingCycle, csrfToken, { offerId, retryOf, configurationQuote } = {}) {
  const configurationQuoteId = configurationQuote?.id
  const configuredAmount = configurationQuote?.amountDueMinor
  const [state, setState] = useState(initialState)
  const [quoteResult, setQuoteResult] = useState(null)
  const [refresh, setRefresh] = useState(0)
  const inFlight = useRef(false)
  const mounted = useRef(false)
  const unresolvedRequest = useRef(null)
  const currentQuote = quoteResult?.organisationId === organisationId && quoteResult?.planCode === planCode &&
    quoteResult?.billingCycle === billingCycle && quoteResult?.offerId === offerId &&
    quoteResult?.configurationQuoteId === configurationQuoteId && quoteResult?.configuredAmount === configuredAmount &&
    quoteResult?.refresh === refresh ? quoteResult : null

  useEffect(() => {
    if (!organisationId || !planCode || !billingCycle) return
    const controller = new AbortController()
    const key = { organisationId, planCode, billingCycle, offerId, configurationQuoteId, configuredAmount, refresh }
    getPaymentQuote(organisationId, planCode, billingCycle, controller.signal, offerId, configurationQuoteId, configuredAmount).then(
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
  }, [organisationId, planCode, billingCycle, offerId, configurationQuoteId, configuredAmount, refresh])

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  function refreshQuote() {
    setState(initialState)
    setRefresh(count => count + 1)
  }

  async function pay(details) {
    if (inFlight.current || !csrfToken) return null
    if (configurationQuote && Date.parse(configurationQuote.expiresAt) <= Date.now() && !unresolvedRequest.current) {
      setState({ ...initialState, error: 'Your subscription quote expired. Review the subscription again.', code: 'QUOTE_EXPIRED' })
      return null
    }

    const retrying = Boolean(unresolvedRequest.current)
    inFlight.current = true
    setState({ submitting: true, unconfirmed: retrying, error: '', code: '' })
    try {
      const progress = await getOrganisationOnboarding(organisationId)
      const serverAttempt = latestPaymentId(progress)
      if (progress.nextStep === 'COMPLETE' || parseComplimentaryActivation(progress.activation)) {
        throw new PaymentRequestError('Payment is no longer needed. Refresh to check your workspace.')
      }
      if (serverAttempt === undefined || progress.nextStep !== 'COMPLETE_PAYMENT') {
        throw new PaymentRequestError('We couldn’t confirm your existing payment status. Check again before paying.', { unconfirmed: true })
      }
      const existingPaymentId = serverAttempt ?? savedPaymentId(organisationId)
      if (existingPaymentId) {
        const existing = await getPaymentStatus(organisationId, existingPaymentId, undefined, {
          immediate: existingPaymentId === retryOf,
        })
        if (existingPaymentId !== retryOf || !canRetryPayment(existing)) return mounted.current ? existing : null
      }
      if (!mounted.current) return null
      const request = unresolvedRequest.current ?? {
        ...details, idempotencyKey: pendingRequest(organisationId, retryOf),
        ...(retryOf ? { retryOfPaymentId: retryOf } : {}),
        ...(configurationQuoteId ? { configurationQuoteId } : {}),
      }
      unresolvedRequest.current = request
      const payment = await startPayment(organisationId, request, csrfToken)
      try {
        sessionStorage.setItem(attemptStorageKey(organisationId), payment.paymentId)
      } catch {
        // The status URL carries the payment reference without storing credentials.
      }
      unresolvedRequest.current = null
      clearPendingRequest(organisationId, retryOf)
      return mounted.current ? payment : null
    } catch (error) {
      const unconfirmed = !(error instanceof PaymentRequestError) || error.unconfirmed
      if (!unconfirmed) {
        unresolvedRequest.current = null
        clearPendingRequest(organisationId, retryOf)
      }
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
