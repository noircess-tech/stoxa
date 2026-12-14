import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import Button from '../../../../components/ui/Button.jsx'

export default function AccessWizard({ title, description, steps, step, onStepChange, children, onBack, backLabel = 'Back', canContinue = true, onContinue, continueLabel = 'Continue', busy = false, final = false }) {
  const total = steps.length
  const current = steps[step] || steps[0]
  const progress = ((step + 1) / total) * 100

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-body/80">Access</p>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-heading sm:text-3xl">{title}</h1>
            {description && <p className="mt-2 max-w-2xl text-sm text-body">{description}</p>}
          </div>
          <p className="text-sm text-body">Step <span className="font-semibold text-heading">{step + 1}</span> of {total}</p>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-surface">
          <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[18rem_minmax(0,1fr)]">
        <nav aria-label="Wizard steps" className="workspace-frame rounded-panel p-3 sm:p-4">
          <ol className="grid gap-2">
            {steps.map((item, index) => {
              const state = index === step ? 'current' : index < step ? 'complete' : 'upcoming'
              return (
                <li key={item.id || item.label}>
                  <button type="button" onClick={() => index < step && onStepChange?.(index)}
                    disabled={index > step}
                    className={`flex w-full items-start gap-3 rounded-control px-3 py-3 text-left transition-colors ${state === 'current' ? 'bg-panel text-heading' : state === 'complete' ? 'text-heading hover:bg-panel/50' : 'text-body/80'}`}>
                    <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold ${state === 'current' ? 'border-accent bg-accent text-on-accent' : state === 'complete' ? 'border-accent/40 bg-surface text-heading' : 'border-accent/15 bg-transparent'}`}>
                      {state === 'complete' ? <Check size={14} strokeWidth={2} /> : index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{item.label}</span>
                      {item.description && <span className="mt-0.5 block text-xs text-body">{item.description}</span>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>

        <section className="workspace-frame rounded-panel p-5 sm:p-6">
          <div className="mb-5 border-b border-accent/10 pb-5">
            <h2 className="text-lg font-semibold text-heading">{current?.label}</h2>
            {current?.description && <p className="mt-1 text-sm text-body">{current.description}</p>}
          </div>

          <div className="min-w-0">{children}</div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-accent/10 pt-5">
            <Button type="button" variant="outline" onClick={onBack} disabled={busy}>
              <ChevronLeft size={16} /> {backLabel}
            </Button>
            <div className="flex items-center gap-3">
              {!final && <p className="hidden text-xs text-body sm:block">You can review everything before saving.</p>}
              <Button type="button" onClick={onContinue} disabled={busy || !canContinue}>
                {busy ? 'Saving...' : continueLabel} {!busy && !final && <ChevronRight size={16} />}
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
