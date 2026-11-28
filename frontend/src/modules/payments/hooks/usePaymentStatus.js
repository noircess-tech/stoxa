import { useEffect, useState } from 'react'
import { getPaymentStatus, PaymentRequestError, paymentStatuses } from '../services/paymentApi.js'

const pollIntervalMs = 5000

export function usePaymentStatus(organisationId, paymentId) {
  const [result, setResult] = useState(null)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    if (!organisationId || !paymentId) return
    const controller = new AbortController()
    let timer

    async function check() {
      try {
        const payment = await getPaymentStatus(organisationId, paymentId, controller.signal)
        if (controller.signal.aborted) return
        setResult({ organisationId, paymentId, refresh, payment })
        if (payment.status === paymentStatuses.pending) timer = window.setTimeout(check, pollIntervalMs)
      } catch (error) {
        if (controller.signal.aborted) return
        const signInRequired = error.status === 401 || error.status === 403
        setResult(current => ({
          organisationId, paymentId, refresh,
          payment: !signInRequired && current?.organisationId === organisationId &&
            current?.paymentId === paymentId ? current.payment : null,
          error: error instanceof PaymentRequestError ? error.message : 'We couldn’t check the payment. Try again.',
          signInRequired,
        }))
      }
    }

    void check()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [organisationId, paymentId, refresh])

  const current = result?.organisationId === organisationId && result?.paymentId === paymentId ? result : null
  return {
    payment: current?.payment ?? null,
    checking: Boolean(paymentId && current?.refresh !== refresh),
    error: current?.refresh === refresh ? current.error : '',
    signInRequired: current?.refresh === refresh && current.signInRequired,
    checkAgain: () => setRefresh(currentRefresh => currentRefresh + 1),
  }
}
