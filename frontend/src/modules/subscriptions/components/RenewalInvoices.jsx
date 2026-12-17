import { useEffect, useRef, useState } from 'react'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Modal from '../../../components/ui/Modal.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import CardCheckoutLauncher from '../../payments/components/CardCheckoutLauncher.jsx'
import MpesaPaymentForm, { normalizeMpesaPhone } from '../../payments/components/MpesaPaymentForm.jsx'
import MpesaTillPaymentForm, { normalizeTillNumber } from '../../payments/components/MpesaTillPaymentForm.jsx'
import PesaLinkTransferDetails from '../../payments/components/PesaLinkTransferDetails.jsx'
import { paymentMethodLabels, paymentMethods } from '../../payments/services/paymentApi.js'
import { checkRenewalPayment, getRenewalBilling, requestRenewalInvoice, startRenewalPayment } from '../services/subscriptionApi.js'
import { validDate } from '../services/subscriptionLifecycle.js'

const dateFormat = new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeZone: 'Africa/Nairobi' })
const invoiceStatus = { OPEN: 'Open', PAID: 'Paid', VOID: 'Void' }
const collectionStatus = { PENDING: 'Pending', PAID: 'Payment received', FAILED: 'Failed' }

export default function RenewalInvoices({ organisationId, csrfToken, refresh }) {
  const [billing, setBilling] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [selection, setSelection] = useState(null)
  const [uncertain, setUncertain] = useState(null)
  const running = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    getRenewalBilling(organisationId, controller.signal).then(data => {
      if (!controller.signal.aborted) setBilling(data)
    }, cause => {
      if (!controller.signal.aborted) setError(cause.message)
    })
    return () => controller.abort()
  }, [organisationId])

  async function load() {
    setBilling(await getRenewalBilling(organisationId))
  }

  async function run(operation) {
    if (running.current) return
    running.current = true
    setBusy(true)
    setError('')
    try {
      await operation()
    } catch (cause) {
      setError(cause.message)
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  function remember(collection) {
    setBilling(previous => ({ ...previous, collections: [
      collection, ...previous.collections.filter(item => item.id !== collection.id),
    ] }))
  }

  function pay(fields) {
    const invoice = billing?.invoices.find(item => item.id === selection?.invoice.id)
    if (!csrfToken || !selection || (!uncertain && (invoice?.status !== 'OPEN' ||
        !invoice.methods?.some(option => option.method === selection.method && option.available === true) ||
        billing.collections.some(collection => collection.invoiceId === invoice.id && collection.status !== 'FAILED')))) return
    const request = uncertain?.request ?? {
      ...fields, method: selection.method, expectedAmountMinor: invoice.amountMinor, idempotencyKey: crypto.randomUUID(),
    }
    const invoiceId = selection.invoice.id
    return run(async () => {
      let collection
      try {
        collection = await startRenewalPayment(organisationId, invoiceId, request, csrfToken)
      } catch (cause) {
        if (cause.unconfirmed || uncertain) setUncertain({ selection, request })
        if (cause.code === 'PAYMENT_IN_PROGRESS' && !uncertain) {
          setSelection(null)
          await load()
        }
        throw cause
      }
      setSelection(null)
      setUncertain(null)
      remember(collection)
      if (collection.status === 'PAID') refresh()
      await load()
    })
  }

  function check(collection) {
    return run(async () => {
      const checked = await checkRenewalPayment(organisationId, collection)
      remember(checked)
      if (checked.status === 'PAID') refresh()
      await load()
    })
  }

  function prepare(invoice, method) {
    setError('')
    setSelection({ invoice, method })
  }

  return (
    <Card surface="inset" className="grid gap-4">
      <div>
        <h3 className="font-bold text-heading">Renewal invoices</h3>
        <p className="mt-1 text-sm">Your invoice includes the subscription and any saved add-ons.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={!billing || busy || !csrfToken || Boolean(uncertain)} onClick={() => run(async () => {
          await requestRenewalInvoice(organisationId, csrfToken)
          await load()
        })}>Check renewal availability</Button>
        {error && !selection && !uncertain && <Button variant="ghost" disabled={busy} onClick={() => run(load)}>Refresh invoices</Button>}
      </div>
      {!billing && !error && <Spinner label="Loading renewal invoices" />}
      {!selection && <ErrorMessage>{error}</ErrorMessage>}
      {uncertain && !selection && (
        <Button className="w-fit" variant="secondary" disabled={busy || !csrfToken} onClick={() => setSelection(uncertain.selection)}>
          Check payment request
        </Button>
      )}
      {billing?.invoices.length === 0 && <p className="text-sm">There are no renewal invoices yet.</p>}
      {billing?.invoices.map(invoice => (
        <RenewalInvoice key={invoice.id} invoice={invoice} collections={billing.collections.filter(item => item.invoiceId === invoice.id)}
          disabled={busy || !csrfToken || Boolean(uncertain)} checking={busy} onPay={prepare} onCheck={check} />
      ))}
      {selection && <RenewalPaymentDialog open={Boolean(selection)} invoice={selection.invoice} method={selection.method}
        busy={busy} uncertain={Boolean(uncertain)} error={error} csrfToken={csrfToken}
        onClose={() => { if (!busy) setSelection(null) }} onPay={pay} />}
    </Card>
  )
}

function RenewalInvoice({ invoice, collections, disabled, checking, onPay, onCheck }) {
  const label = invoice.purpose === 'TRIAL_CONVERSION' ? 'Trial conversion' : 'Subscription renewal'
  const payable = invoice.status === 'OPEN' && collections.every(item => item.status === 'FAILED')
  const methods = invoice.methods?.filter(option => option.available === true && Object.hasOwn(paymentMethodLabels, option.method)) ?? []
  return (
    <section className="grid gap-3 border-t border-accent/20 pt-4" aria-label={label}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-semibold text-heading">{label}</h4>
          {validDate(invoice.dueAt) && <p className="mt-1 text-sm">Due {dateFormat.format(new Date(invoice.dueAt))}</p>}
          {validDate(invoice.periodStart) && validDate(invoice.periodEnd) && (
            <p className="text-sm">{dateFormat.format(new Date(invoice.periodStart))} to {dateFormat.format(new Date(invoice.periodEnd))}</p>
          )}
        </div>
        <p className="text-sm font-semibold text-heading">{formatKes(invoice.amountMinor)} · {invoiceStatus[invoice.status]}</p>
      </div>
      {payable && (
        methods.length ? <div className="flex flex-wrap gap-2">{methods.map(({ method }) => (
          <Button key={method} variant="outline" disabled={disabled} onClick={() => onPay(invoice, method)}>
            Pay with {paymentMethodLabels[method]}
          </Button>
        ))}</div> : <p className="text-sm">Online payment methods are unavailable for this invoice.</p>
      )}
      {collections.map(collection => (
        <RenewalCollection key={collection.id} invoice={invoice} collection={collection} busy={checking} onCheck={onCheck} />
      ))}
    </section>
  )
}

function RenewalCollection({ invoice, collection, busy, onCheck }) {
  const { material, method, status } = collection
  const cardAccessCode = method === paymentMethods.card && typeof material?.accessCode === 'string' ? material.accessCode : null
  const transfer = method === paymentMethods.pesalink && material?.bankAccountNumber && material?.bankNarration && validDate(material.expiresAt)
    ? { accountNumber: material.bankAccountNumber, accountName: material.bankAccountName, bankName: material.bankName,
      narration: material.bankNarration, expiresAt: material.expiresAt } : null
  return (
    <div className="grid gap-2 text-sm">
      <p>{paymentMethodLabels[method]} · {collectionStatus[status]}</p>
      {status === 'PAID' && invoice.status !== 'PAID' && (
        <p role="status">Your payment was received. Contact support if the invoice remains unpaid.</p>
      )}
      {status === 'PENDING' && <>
        {cardAccessCode && <CardCheckoutLauncher accessCode={cardAccessCode} disabled={busy} onPaymentUpdate={() => onCheck(collection)} />}
        {transfer && <PesaLinkTransferDetails details={transfer} amountMinor={invoice.amountMinor} />}
        {!cardAccessCode && !transfer && (
          <p role="status">{method === paymentMethods.mpesa || method === paymentMethods.till
            ? 'Check your phone for the payment prompt. Confirm the status here before attempting another payment.'
            : 'Payment instructions are pending. Check this payment before starting another.'}</p>
        )}
        <Button className="w-fit" variant="secondary" disabled={busy} onClick={() => onCheck(collection)}>Check this payment</Button>
      </>}
    </div>
  )
}

function RenewalPaymentDialog({ open, invoice, method, busy, uncertain, error, csrfToken, onClose, onPay }) {
  const [value, setValue] = useState('')
  const [fieldError, setFieldError] = useState('')
  async function submit(event) {
    event.preventDefault()
    if (busy || !csrfToken) return
    const fields = {}
    if (!uncertain && method === paymentMethods.mpesa) {
      fields.phoneNumber = normalizeMpesaPhone(value)
      if (!fields.phoneNumber) { setFieldError('Enter a valid Kenyan M-PESA phone number.'); return }
    }
    if (!uncertain && method === paymentMethods.till) {
      fields.tillNumber = normalizeTillNumber(value)
      if (!/^\d{5,10}$/.test(fields.tillNumber ?? '')) { setFieldError('Enter a Till number with 5–10 digits.'); return }
    }
    setFieldError('')
    await onPay(fields)
  }

  return (
    <Modal open={open} onClose={onClose} title="Confirm invoice payment">
      <form className="grid gap-4" onSubmit={submit}>
        <p className="text-sm">Confirm <strong className="text-heading">{formatKes(invoice.amountMinor)}</strong> using {paymentMethodLabels[method]}.</p>
        {!uncertain && method === paymentMethods.mpesa &&
          <MpesaPaymentForm value={value} onChange={setValue} error={fieldError} disabled={busy} />}
        {!uncertain && method === paymentMethods.till &&
          <MpesaTillPaymentForm value={value} onChange={setValue} error={fieldError} disabled={busy} />}
        <ErrorMessage>{error}</ErrorMessage>
        <Button type="submit" disabled={busy || !csrfToken}>
          {busy ? 'Checking payment…' : uncertain ? 'Check payment request' : 'Confirm payment'}
        </Button>
      </form>
    </Modal>
  )
}
