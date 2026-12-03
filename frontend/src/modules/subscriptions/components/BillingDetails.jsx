import RenewalInvoices from './RenewalInvoices.jsx'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Modal from '../../../components/ui/Modal.jsx'
import Toast from '../../../components/feedback/Toast.jsx'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import { registrationPaths } from '../../../constants/routePaths.js'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import { runBillingAction } from '../services/subscriptionApi.js'
import { arrangements, billingActionLabels, billingEventLabels, minorAmount, validDate } from '../services/subscriptionLifecycle.js'

const dateFormat = new Intl.DateTimeFormat('en-KE', { dateStyle: 'long', timeZone: 'Africa/Nairobi' })
const dayMs = 24 * 60 * 60 * 1000
const verificationLabels = {
  AWAITING_CHECKOUT: 'Awaiting verification', PENDING: 'Pending', VERIFIED: 'Verified', FAILED: 'Unsuccessful', CANCELLED: 'Cancelled',
}
const refundLabels = { PENDING: 'Pending', COMPLETED: 'Processed', FAILED: 'Unsuccessful' }

function date(value) {
  return validDate(value) ? dateFormat.format(new Date(value)) : null
}

function amount(value) {
  return value === 0 ? 'KES 0.00' : minorAmount(value) ? formatKes(value) : null
}

function displayRows(subscription) {
  const trial = subscription.trial
  const complimentary = subscription.arrangement === arrangements.complimentary
  const remaining = subscription.status === 'ACTIVE_TRIAL' && validDate(trial?.expiresAt)
    ? Math.max(0, Math.ceil((Date.parse(trial.expiresAt) - Date.now()) / dayMs))
    : null
  return [
    ['Subscription arrangement', complimentary ? 'Complimentary' : subscription.status === 'ACTIVE_TRIAL' ? 'Enterprise free trial' : null],
    ['Subscription amount', amount(subscription.currentAmountMinor)],
    ['Trial started', date(trial?.startAt)],
    ['Trial expires', date(trial?.expiresAt)],
    ['Trial remaining', remaining == null ? null : `${remaining} ${remaining === 1 ? 'day' : 'days'}`],
    ['Trial discount', Number.isInteger(trial?.discountBps) && trial.discountBps >= 0 && trial.discountBps <= 10_000 ? `${trial.discountBps / 100}%` : null],
    ['Upcoming billing amount', amount(subscription.upcomingAmountMinor)],
    ['Next billing date', date(subscription.nextBillingAt)],
    ['Payment method verification', verificationLabels[subscription.verificationStatus]],
    ['Automatic renewal', typeof subscription.autoRenewal === 'boolean' ? (subscription.autoRenewal ? 'Enabled' : 'Disabled') : null],
    ['Payment exemption', complimentary && subscription.paymentExempt === true ? 'Approved' : null],
    ['Complimentary access expires', complimentary ? date(subscription.complimentary?.expiresAt) : null],
    ['Verification refund', refundLabels[subscription.refundStatus]],
  ].filter(([, value]) => value)
}

export default function BillingDetails({ subscription, csrfToken, organisationId, refresh }) {
  const navigate = useNavigate()
  const [action, setAction] = useState(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [managementUrl, setManagementUrl] = useState(null)
  const request = useRef(null)
  const actions = Array.isArray(subscription.actions)
    ? [...new Set(subscription.actions.filter(value => Object.hasOwn(billingActionLabels, value)))]
    : []
  const rows = displayRows(subscription)
  const history = Array.isArray(subscription.billingHistory) ? subscription.billingHistory.filter(item =>
    typeof item?.id === 'string' && validDate(item.at) && minorAmount(item.amountMinor) && item.currency === 'KES' &&
    ['PAID', 'FAILED', 'REFUNDED'].includes(item.status),
  ) : null
  const notices = Array.isArray(subscription.notices) ? subscription.notices.filter(item =>
    typeof item?.id === 'string' && Object.hasOwn(billingEventLabels, item.type) && validDate(item.at),
  ) : []
  const managed = subscription.arrangement === arrangements.trial && subscription.billingManagement

  if (!subscription.billingManagement && !rows.length && !actions.length && !history && !notices.length && !managed) return null

  async function confirm() {
    if (!action || !csrfToken || pending) return
    const intent = request.current?.action === action ? request.current : { action, idempotencyKey: crypto.randomUUID() }
    if (request.current?.running) return
    request.current = { ...intent, running: true }
    setPending(true)
    setError('')
    try {
      const result = await runBillingAction(organisationId, intent, csrfToken)
      request.current = null
      setAction(null)
      setMessage(result.status === 'PENDING' ? 'Your request is being processed.' : 'Billing request received.')
      setManagementUrl(result.managementUrl)
      if (result.next === 'CHOOSE_PLAN') navigate(registrationPaths.plan)
      else if (!result.managementUrl) refresh()
    } catch (cause) {
      request.current = intent
      setError(cause.message)
    } finally {
      setPending(false)
    }
  }

  function openAction(next) {
    setError('')
    setManagementUrl(null)
    setAction(next)
  }

  return (
    <section aria-labelledby="billing-details-heading" className="mt-8 grid gap-4">
      <h2 id="billing-details-heading" className="text-xl font-bold text-heading">Billing details</h2>
      {subscription.billingManagement && <RenewalInvoices key={organisationId} organisationId={organisationId} csrfToken={csrfToken} refresh={refresh} />}
      {rows.length > 0 && (
        <Card surface="raised">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {rows.map(([label, value]) => <div key={label}><dt>{label}</dt>
              <dd className="font-semibold text-heading">{value}</dd></div>)}
          </dl>
        </Card>
      )}
      {actions.length > 0 && <div className="flex flex-wrap gap-3">
        {actions.map(value => <Button variant="secondary" key={value} onClick={() => openAction(value)} disabled={pending}>
          {billingActionLabels[value]}
        </Button>)}
      </div>}
      {managed && !actions.length && <p className="text-sm">Online billing actions aren’t available for this subscription yet.</p>}
      {managementUrl && <a className="text-action w-fit" href={managementUrl}>Continue with Paystack</a>}
      {history && (
        <Card as="section" surface="inset" aria-labelledby="billing-history">
          <h3 id="billing-history" className="font-bold text-heading">Billing history</h3>
          {history.length ? <ul className="mt-3 grid gap-2 text-sm">
            {history.map(item => <li className="flex flex-wrap justify-between gap-2" key={item.id}>
              <time dateTime={item.at}>{date(item.at)}</time>
              <span>{amount(item.amountMinor)} · {item.status.toLowerCase()}</span>
            </li>)}
          </ul> : <p className="mt-2 text-sm">There are no billing records yet.</p>}
        </Card>
      )}
      {notices.length > 0 && (
        <Card as="section" surface="inset" aria-labelledby="billing-updates">
          <h3 id="billing-updates" className="font-bold text-heading">Billing updates</h3>
          <ul className="mt-3 grid gap-2 text-sm">
            {notices.map(notice => <li className="flex flex-wrap justify-between gap-2" key={notice.id}>
              <span>{billingEventLabels[notice.type]}</span><time dateTime={notice.at}>{date(notice.at)}</time>
            </li>)}
          </ul>
        </Card>
      )}
      <Modal open={Boolean(action)} title={billingActionLabels[action] ?? 'Manage billing'}
        onClose={() => { if (!pending) setAction(null) }}>
        <p className="text-sm">Confirm this request for {subscription.planName}.</p>
        {action === 'CANCEL_RENEWAL' && <p className="mt-2 text-sm">This cancels unpaid renewal invoices and stops automatic renewal. You can request a manual renewal when eligible.</p>}
        <ErrorMessage className="mt-3">{error}</ErrorMessage>
        <Button className="mt-4" onClick={confirm} disabled={pending || !csrfToken}>{pending ? 'Submitting…' : 'Confirm'}</Button>
      </Modal>
      <Toast onDismiss={() => setMessage('')} tone="info">{message}</Toast>
    </section>
  )
}
