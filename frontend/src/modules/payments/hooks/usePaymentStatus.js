import { useEffect, useRef, useState } from 'react'
import { getPaymentStatus, PaymentRequestError, paymentStatuses } from '../services/paymentApi.js'

const pollIntervalMs = 5000

export function usePaymentStatus(organisationId, paymentId) {
  const [result, setResult] = useState(null)
  const [refresh, setRefresh] = useState(0)
  // Set by checkAgain so the next run skips the server's poll throttle. Consumed
  // on use, so a later automatic poll goes back to the ordinary path.
  const immediate = useRef(false)

  useEffect(() => {
    if (!organisationId || !paymentId) return
    const controller = new AbortController()
    let timer

    async function check() {
      const urgent = immediate.current
      immediate.current = false
      try {
        const payment = await getPaymentStatus(organisationId, paymentId, controller.signal, { immediate: urgent })
        if (controller.signal.aborted) return
        setResult({ organisationId, paymentId, refresh, payment })
        /**
         * Only a pending attempt keeps polling. A failed or expired one is
         * finished: continuing would keep asking the server about a payment
         * nothing can change, and leave the customer on a screen that never
         * settles.
         */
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
    /**
     * Re-checks now rather than waiting for the next poll. Used when the payment
     * popup closes, where the provider already knows the outcome and the
     * customer is watching the screen.
     */
    checkAgain: () => {
      immediate.current = true
      setRefresh(currentRefresh => currentRefresh + 1)
    },
  }
}
