import { Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'

export default function CapacityControlRow({
  item,
  cycleMeta,
  disabled = false,
  onChangeTotal,
}) {
  const { key, label, Icon, included, additional, total, unitMinor, amountMinor, min, sliderMax, max } = item
  const [draftInput, setDraftInput] = useState(String(total))
  const [editing, setEditing] = useState(false)

  const sliderSpan = Math.max(1, sliderMax - min)
  const sliderPct = Math.min(100, Math.max(0, ((total - min) / sliderSpan) * 100))
  const inputId = `capacity-total-${key}`
  const sliderId = `capacity-slider-${key}`
  const displayValue = editing ? draftInput : String(total)

  function handleNumericChange(raw) {
    const cleaned = raw.replace(/[^\d]/g, '')
    setDraftInput(cleaned)
    if (cleaned === '') return
    const parsed = Number.parseInt(cleaned, 10)
    if (!Number.isSafeInteger(parsed)) return
    if (parsed >= min) {
      onChangeTotal(key, Math.min(max, parsed))
    }
  }

  function handleBlur() {
    setEditing(false)
    const parsed = Number.parseInt(draftInput, 10)
    if (!Number.isSafeInteger(parsed) || parsed < min) {
      setDraftInput(String(total))
      return
    }
    const clamped = Math.min(max, Math.max(min, parsed))
    setDraftInput(String(clamped))
    if (clamped !== total) onChangeTotal(key, clamped)
  }

  return (
    <div id={`configure-${key}`} className="space-y-3.5 py-4 first:pt-1 last:pb-1">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg border border-accent/25 bg-accent/10 text-accent">
            <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <label htmlFor={inputId} className="block text-sm font-semibold text-heading sm:text-base">
              {label}
            </label>
            <p className="mt-0.5 text-xs text-body/90 tabular-nums">
              <span>{included} included</span>
              <span aria-hidden="true"> · </span>
              <span>{formatKes(unitMinor)} per additional / {cycleMeta.shortPeriod}</span>
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-2xl leading-none font-bold text-heading tabular-nums">{total}</p>
          <p className="mt-1 text-xs text-body/90 tabular-nums">
            {additional > 0
              ? `${additional} additional · +${formatKes(amountMinor)}`
              : 'Included in plan'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
        <div className="min-w-[10rem] flex-1">
          <label htmlFor={sliderId} className="sr-only">
            Adjust total {label.toLowerCase()}
          </label>
          <input
            id={sliderId}
            type="range"
            min={min}
            max={sliderMax}
            step={1}
            value={Math.min(sliderMax, total)}
            disabled={disabled}
            onChange={event => onChangeTotal(key, Number(event.target.value))}
            style={{ '--slider-progress': `${sliderPct}%` }}
            className="stoxa-slider w-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          />
          <div className="mt-1 flex justify-between text-[0.7rem] text-body/70 tabular-nums" aria-hidden="true">
            <span>{min} min</span>
            <span>{sliderMax}</span>
          </div>
        </div>

        <div className="inline-flex shrink-0 items-center rounded-control border border-accent/30 bg-surface/80 p-0.5">
          <button
            type="button"
            aria-label={`Decrease ${label}`}
            disabled={disabled || total <= min}
            onClick={() => onChangeTotal(key, total - 1)}
            className="grid size-9 cursor-pointer place-items-center rounded-[0.55rem] text-body transition-colors
              hover:bg-panel/80 hover:text-heading focus-visible:outline-2 focus-visible:outline-accent
              disabled:cursor-default disabled:opacity-35"
          >
            <Minus size={15} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <input
            id={inputId}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            step={1}
            disabled={disabled}
            value={displayValue}
            onFocus={() => {
              setDraftInput(String(total))
              setEditing(true)
            }}
            onBlur={handleBlur}
            onChange={event => handleNumericChange(event.target.value)}
            aria-label={`Total ${label}`}
            className="w-16 bg-transparent py-1.5 text-center text-sm font-semibold text-heading tabular-nums
              focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <button
            type="button"
            aria-label={`Increase ${label}`}
            disabled={disabled || total >= max}
            onClick={() => onChangeTotal(key, total + 1)}
            className="grid size-9 cursor-pointer place-items-center rounded-[0.55rem] text-body transition-colors
              hover:bg-panel/80 hover:text-heading focus-visible:outline-2 focus-visible:outline-accent
              disabled:cursor-default disabled:opacity-35"
          >
            <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}
