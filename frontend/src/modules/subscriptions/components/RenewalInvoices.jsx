import CardCheckoutLauncher from '../../payments/components/CardCheckoutLauncher.jsx'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getJson, postJson } from '../../../services/apiClient.js'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'

export default function RenewalInvoices({ organisationId, csrfToken, refresh }) {
  const [billing, setBilling] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [phone, setPhone] = useState('')
  const [till, setTill] = useState('')
  const intent = useRef(null)
  const base = `/api/organisations/${encodeURIComponent(organisationId)}/subscription`
  const read = useCallback(async (signal) => {
    const response = await getJson(`${base}/billing`, { sessionRequired: true, cache: 'no-store', signal })
    if (!response.ok) throw new Error('Could not load billing invoices.')
    return response.json()
  }, [base])
  const load = useCallback(async () => { setBilling(await read()) }, [read])
  useEffect(() => {
    const controller = new AbortController()
    read(controller.signal).then(data => {
      if (!controller.signal.aborted) setBilling(data)
    }, cause => { if (!controller.signal.aborted) setError(cause.message) })
    return () => controller.abort()
  }, [read])
  async function act(path, body = {}) {
    if (busy) return
    setBusy(true); setError('')
    try {
      const response = await postJson(`${base}${path}`, body, { csrfToken, sessionRequired: true })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message ?? 'Billing request could not be completed.')
      await load()
      return result
    } catch (cause) { setError(cause.message) }
    finally { setBusy(false) }
  }
  async function pay(invoice, method) {
    const target = `${invoice.id}:${method}`
    if (intent.current?.target !== target) intent.current = { target, idempotencyKey: crypto.randomUUID() }
    await act(`/invoices/${encodeURIComponent(invoice.id)}/pay`, {
      method, expectedAmountMinor: invoice.amountMinor, idempotencyKey: intent.current.idempotencyKey, phoneNumber: phone, tillNumber: till,
    })
  }
  async function check(id) {
    if (busy) return
    setBusy(true); setError('')
    try {
      const response = await getJson(`${base}/collections/${encodeURIComponent(id)}`, { sessionRequired: true, cache: 'no-store' })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message ?? 'Could not check this payment.')
      await load()
      if (result.status === 'PAID') refresh()
    } catch (cause) { setError(cause.message) }
    finally { setBusy(false) }
  }
  return <Card surface="inset">
    <h3 className="font-bold text-heading">Renewal invoices</h3>
    <p className="my-2 text-sm">Renewals include your saved add-ons. Do not start another payment while one is pending.</p>
    <Button variant="secondary" disabled={busy || !csrfToken} onClick={() => act('/invoices')}>Check renewal availability</Button>
    <ErrorMessage>{error}</ErrorMessage>
    {billing?.invoices?.map(invoice => {
      const collections = billing.collections.filter(c => c.invoiceId === invoice.id)
      const pending = collections.find(c => c.status === 'PENDING')
      return <section className="mt-4 grid gap-3" key={invoice.id}>
        <p>{formatKes(invoice.amountMinor)} · {invoice.status} · due {new Date(invoice.dueAt).toLocaleDateString()}</p>
        {invoice.status === 'OPEN' && !pending && <>
          {invoice.methods?.some(m => m.available && m.method === 'MPESA') && <label>Wallet phone<input className="block" value={phone} onChange={e => setPhone(e.target.value)} placeholder="2547…" /></label>}
          {invoice.methods?.some(m => m.available && m.method === 'MPESA_TILL') && <label>Business Till<input className="block" value={till} onChange={e => setTill(e.target.value)} /></label>}
          <div className="flex flex-wrap gap-2">{invoice.methods?.filter(m => m.available).map(m => <Button key={m.method} disabled={busy || !csrfToken} onClick={() => pay(invoice, m.method)}>Pay with {m.method.replaceAll('_', ' ')}</Button>)}</div>
        </>}
        {collections.map(c => <div key={c.id} className="grid gap-2 text-sm">
          <p>{c.method} · {c.status}</p>
          {c.status === 'PENDING' && <>
            {c.material?.accessCode && <CardCheckoutLauncher accessCode={c.material.accessCode} disabled={busy} onPaymentUpdate={() => check(c.id)} />}
            {c.material?.bankAccountNumber && <p>Bank: {c.material.bankName}. Account: {c.material.bankAccountNumber}. Name: {c.material.bankAccountName}. Required narration: {c.material.bankNarration}. Expires: {c.material.expiresAt}.</p>}
            <Button variant="secondary" disabled={busy} onClick={() => check(c.id)}>Check this payment</Button>
          </>}
        </div>)}
      </section>
    })}
  </Card>
}
