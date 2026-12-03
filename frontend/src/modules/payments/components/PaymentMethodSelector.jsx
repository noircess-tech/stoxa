import { paymentMethodLabels, paymentMethods } from '../services/paymentApi.js'
import { domAnimation, LazyMotion, m, useReducedMotion } from 'framer-motion'
import WorkspaceIcon from '../../workspace/components/WorkspaceIcon.jsx'
import PaymentMethodIcon from './PaymentMethodIcon.jsx'

const options = [
  { method: paymentMethods.card, description: 'Pay securely with a debit or credit card.' },
  { method: paymentMethods.mpesa, description: 'Pay from your personal M-PESA wallet.' },
  { method: paymentMethods.till, description: 'Pay from your business M-PESA Till.' },
  { method: paymentMethods.pesalink, description: 'Pay from your bank account.' },
]

export default function PaymentMethodSelector({ value, onChange, disabled, methods }) {
  const reducedMotion = useReducedMotion()
  if (!methods) return null
  return (
    <LazyMotion features={domAnimation}>
    <fieldset disabled={disabled} className="grid min-w-0 gap-2.5">
      <legend className="mb-2 text-sm font-bold text-heading">Payment method</legend>
      {options.map(({ method, description }) => {
        const quotedMethod = methods.find(option => option.method === method)
        const available = quotedMethod?.available === true
        const label = paymentMethodLabels[method]
        const hintId = `payment-method-${method.toLowerCase()}-hint`
        return (
          <label key={method} className={'relative flex min-h-20 items-center gap-3 rounded-control border px-3 py-2.5 motion-safe:transition-colors ' +
            (available ? 'cursor-pointer border-accent/30 bg-surface/85 hover:border-accent/80 has-checked:border-accent has-checked:bg-panel/80 has-focus-visible:outline-2 has-focus-visible:outline-accent' :
              'cursor-not-allowed border-accent/15 bg-surface/40')}>
            <input className={'absolute inset-0 m-0 size-full opacity-0 ' + (available ? 'cursor-pointer' : 'cursor-not-allowed')}
              type="radio" name="payment-method" aria-label={label} aria-describedby={hintId}
              value={method} checked={value === method && available} required disabled={!available}
              onChange={() => onChange(method)} />
            <PaymentMethodIcon method={method} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-heading">{label}</span>
              <span id={hintId} className="mt-0.5 block text-xs leading-relaxed text-body">
                {available ? <>{description} {method === paymentMethods.card ? 'Eligible cards can support automatic renewal.' : 'Manual renewal.'}</> :
                  quotedMethod?.reason || 'Unavailable for this checkout.'}
              </span>
            </span>
            {!available && <span className="shrink-0 text-xs font-semibold text-body">Unavailable</span>}
            {available && <m.span aria-hidden="true" animate={{ scale: value === method ? 1 : .9 }} transition={{ duration: reducedMotion ? 0 : .15 }}
              className={'grid size-5 shrink-0 place-items-center rounded-full border border-accent ' +
                (value === method ? 'bg-accent text-on-accent' : '')}>
              {value === method && <WorkspaceIcon name="check" className="size-3.5" />}
            </m.span>}
          </label>
        )
      })}
    </fieldset>
    </LazyMotion>
  )
}
