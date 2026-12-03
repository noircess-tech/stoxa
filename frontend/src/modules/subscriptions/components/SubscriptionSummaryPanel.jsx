import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { RotateCcw } from 'lucide-react'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import Button from '../../../components/ui/Button.jsx'

export default function SubscriptionSummaryPanel({
  summary,
  quote,
  primaryAction,
  onReset,
  resetLabel = 'Reset configuration',
  resetDisabled = false,
  footerNote,
  extraContent,
}) {
  const reduceMotion = useReducedMotion()
  const { plan, TierIcon, cycleMeta, capacities, baseMinor, addOnCapacityLines, moduleLines, savingsMinor, tax, totalMinor, trial } = summary

  const dueNowMinor = quote?.amountDueMinor ?? trial?.payableTodayMinor ?? totalMinor
  const showTrialBreakdown = Boolean(trial)

  return (
    <section
      aria-labelledby="your-subscription-heading"
      className="rounded-card border border-accent/25 bg-canvas/55 p-5 backdrop-blur-md sm:p-6"
    >
      <div className="flex items-start justify-between gap-3 border-b border-accent/20 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-control border border-accent/30 bg-accent/14 text-accent">
            {TierIcon && <TierIcon size={22} strokeWidth={1.5} aria-hidden="true" />}
          </span>
          <div className="min-w-0">
            <h3 id="your-subscription-heading" className="text-lg font-bold tracking-tight text-heading">
              Your subscription
            </h3>
            <p className="mt-0.5 text-sm text-body">
              <span className="font-semibold text-heading">{plan.name}</span>
              <span aria-hidden="true"> · </span>
              <span>{cycleMeta.label} billing</span>
            </p>
          </div>
        </div>
      </div>

      <dl
        aria-label="Configured capacity"
        className={`grid ${capacities.length === 1 ? 'w-fit' : capacities.length === 4 ? 'grid-cols-2 gap-y-3 sm:grid-cols-4' : 'grid-cols-3'}
          divide-x divide-accent/20 border-b border-accent/20 py-4 text-center`}
      >
        {capacities.map(({ key, label, Icon, total, additional }) => (
          <div key={key} className="flex min-w-0 flex-col items-center px-1.5">
            <Icon size={18} strokeWidth={1.5} className="text-accent" aria-hidden="true" />
            <dd className="mt-1.5 text-xl leading-none font-bold text-heading tabular-nums">{total}</dd>
            <dt className="mt-1 text-xs text-body">{label}</dt>
            {additional > 0 && (
              <span className="mt-0.5 text-[0.7rem] text-accent tabular-nums">+{additional} added</span>
            )}
          </div>
        ))}
      </dl>

      <dl aria-label="Pricing breakdown" className="space-y-2.5 py-4 text-sm">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-body">{plan.name} subscription</dt>
          <dd className="font-semibold text-heading tabular-nums">{formatKes(baseMinor)}</dd>
        </div>

        {addOnCapacityLines.map(line => (
          <div key={line.key} className="flex items-baseline justify-between gap-3">
            <dt className="text-body">
              {line.label} <span className="text-xs text-body/80 tabular-nums">({line.quantity})</span>
            </dt>
            <dd className="font-semibold text-heading tabular-nums">{formatKes(line.amountMinor)}</dd>
          </div>
        ))}

        {moduleLines.map(line => (
          <div key={line.id} className="flex items-baseline justify-between gap-3">
            <dt className="text-body">{line.name} module</dt>
            <dd className="font-semibold text-heading tabular-nums">{formatKes(line.amountMinor)}</dd>
          </div>
        ))}

        {savingsMinor > 0 && (
          <div className="flex items-baseline justify-between gap-3 text-xs">
            <dt className="text-body/90">Annual billing savings included</dt>
            <dd className="font-semibold text-accent tabular-nums">{formatKes(savingsMinor)}</dd>
          </div>
        )}

        {tax && (
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-body">
              Tax{tax.mode === 'INCLUSIVE' ? ' (included)' : ''}
            </dt>
            <dd className="font-semibold text-heading tabular-nums">{formatKes(tax.amountMinor)}</dd>
          </div>
        )}
      </dl>

      <div className="border-t border-accent/25 pt-4">
        {showTrialBreakdown ? (
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-body">{trial.durationMonths}-month trial subscription</span>
              <span className="font-semibold text-heading tabular-nums">{formatKes(trial.subscriptionTodayMinor)}</span>
            </div>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-body">Payment-method verification charge</span>
              <span className="font-semibold text-heading tabular-nums">{formatKes(trial.verificationMinor)}</span>
            </div>
            <div className="border-t border-accent/20 pt-3">
              <p className="text-xs font-medium text-body">Payable today</p>
              <LazyMotion features={domAnimation}>
                <m.p
                  key={dueNowMinor}
                  aria-live="polite"
                  initial={reduceMotion ? false : { opacity: 0.6, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.16, ease: 'easeOut' }}
                  className="mt-1 text-3xl font-bold tracking-tight text-heading tabular-nums"
                >
                  {formatKes(dueNowMinor)}
                </m.p>
              </LazyMotion>
              <p className="mt-1.5 text-xs text-body tabular-nums">
                Recurring after trial: {formatKes(trial.recurringAfterTrialMinor)} / {cycleMeta.period}
              </p>
            </div>
          </div>
        ) : (
          <div>
            <p className="text-xs font-medium text-body">
              {quote ? 'Amount payable today' : 'Subscription total'}
            </p>
            <LazyMotion features={domAnimation}>
              <m.div
                key={`${dueNowMinor}-${cycleMeta.value}`}
                aria-live="polite"
                initial={reduceMotion ? false : { opacity: 0.6, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.16, ease: 'easeOut' }}
                className="mt-1 flex items-baseline gap-1.5"
              >
                <span className="text-3xl font-bold tracking-tight text-heading tabular-nums">
                  {formatKes(dueNowMinor)}
                </span>
                <span className="text-sm text-body">/ {cycleMeta.period}</span>
              </m.div>
            </LazyMotion>
            {quote?.nextBillingAt && Number.isFinite(Date.parse(quote.nextBillingAt)) && (
              <p className="mt-1.5 text-xs text-body">
                Next billing date{' '}
                {new Intl.DateTimeFormat('en-KE', { dateStyle: 'long', timeZone: 'Africa/Nairobi' }).format(
                  new Date(quote.nextBillingAt),
                )}
                .
              </p>
            )}
          </div>
        )}
      </div>

      {extraContent && <div className="mt-4">{extraContent}</div>}

      {(primaryAction || onReset) && (
        <div className="mt-5 space-y-2">
          {primaryAction && (
            <Button
              to={primaryAction.to}
              href={primaryAction.href}
              onClick={primaryAction.onClick}
              disabled={primaryAction.disabled}
              className="w-full"
            >
              {primaryAction.label}
            </Button>
          )}
          {onReset && (
            <Button
              variant="ghost"
              disabled={resetDisabled}
              onClick={onReset}
              className="w-full text-xs sm:text-sm"
            >
              <RotateCcw size={15} strokeWidth={1.5} aria-hidden="true" />
              {resetLabel}
            </Button>
          )}
        </div>
      )}

      {footerNote && <p className="mt-3 text-xs leading-relaxed text-body/85">{footerNote}</p>}
    </section>
  )
}
