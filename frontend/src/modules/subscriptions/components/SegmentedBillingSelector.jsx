import { domMax, LazyMotion, m, useReducedMotion } from 'framer-motion'
import { useId } from 'react'
import { billingCycleOptions } from '../services/subscriptionPricingService.js'

export default function SegmentedBillingSelector({ value, onChange, label = 'Billing cycle', annualDiscount, disabled = false, className = '' }) {
  const layoutId = useId()
  const reduceMotion = useReducedMotion()

  return (
    <LazyMotion features={domMax}>
      <div
        role="group"
        aria-label={label}
        className={`inline-grid grid-cols-2 rounded-control border border-accent/25 bg-surface/65 p-1 ${className}`}
      >
        {billingCycleOptions.map(option => {
          const active = value === option.value
          return (
            <button
              key={option.value}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className="relative flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-[0.65rem] px-3.5 text-sm font-semibold
                transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent
                disabled:cursor-default disabled:opacity-50 sm:px-4"
            >
              {active && (
                <m.span
                  layoutId={reduceMotion ? undefined : `billing-pill-${layoutId}`}
                  transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[0.65rem] border border-accent/45 bg-panel/90 shadow-[inset_0_1px_0_rgba(255,255,240,0.12)]"
                />
              )}
              <span className={`relative z-10 ${active ? 'text-heading' : 'text-body hover:text-heading'}`}>
                {option.label}
              </span>
              {option.value === 'ANNUAL' && annualDiscount > 0 && (
                <span className={`relative z-10 text-xs font-medium ${active ? 'text-accent' : 'text-body/80'}`}>
                  Save {annualDiscount}%
                </span>
              )}
            </button>
          )
        })}
      </div>
    </LazyMotion>
  )
}
