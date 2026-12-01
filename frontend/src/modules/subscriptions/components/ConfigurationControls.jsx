import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import ModuleIcon from '../../landing/components/ModuleIcon.jsx'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import { eligibleAddons, priceFor } from '../data/subscriptionConfiguration.js'

export function canSelectModule(catalogue, addon) {
  return addon.released || catalogue.preorders || !catalogue.enabled
}

export default function ConfigurationControls({ catalogue, configuration, calculation, onChange, trial = false }) {
  const modules = eligibleAddons(catalogue, configuration.planCode)
  const period = configuration.billingCycle === 'ANNUAL' ? 'year' : 'month'

  function changeModule(id, selected) {
    onChange({ ...configuration, moduleAddons: selected
      ? [...configuration.moduleAddons, id] : configuration.moduleAddons.filter(module => module !== id) })
  }

  function changeQuantity(key, input) {
    const quantity = input === '' ? 0 : Number(input)
    if (!Number.isSafeInteger(quantity) || quantity < 0) return
    onChange({ ...configuration, capacity: { ...configuration.capacity, [key]: quantity } })
  }

  return (
    <div className="grid min-w-0 gap-8">
      {modules.length > 0 && (
        <fieldset className="min-w-0">
          <legend className="text-xl font-bold text-heading">Extend your business capabilities</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {modules.map(addon => {
              const checked = configuration.moduleAddons.includes(addon.id)
              return <label key={addon.id} id={'configure-' + addon.id} className="public-inset flex gap-3 rounded-control p-3 has-checked:border-accent">
                <ModuleIcon icon={addon.icon} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-heading">{addon.name}</span>
                  <span className="mt-1 block text-sm">{formatKes(priceFor(addon, configuration.billingCycle))} / {period}</span>
                  <span className="mt-1 block text-xs">{addon.released ? 'Available' : catalogue.preorders ? 'Pre-order' : 'Forthcoming'}</span>
                  <span className="mt-2 block text-sm leading-relaxed">{addon.description}</span>
                </span>
                <Checkbox checked={checked} disabled={!checked && (trial || !canSelectModule(catalogue, addon))}
                  onChange={event => changeModule(addon.id, event.target.checked)} />
              </label>
            })}
          </div>
        </fieldset>
      )}
      <fieldset className="min-w-0">
        <legend className="text-xl font-bold text-heading">Configure your operational capacity</legend>
        {trial && <p className="mt-2 text-sm">Paid add-ons during a trial require billing approval.</p>}
        <div className="mt-3 grid gap-2">
          {calculation.capacityLines.map(line => {
            const allowed = !line.requiresModule || calculation.moduleCodes.includes(line.requiresModule)
            const disabled = (trial || !allowed) && line.quantity === 0
            const inputId = 'capacity-' + line.key
            return <div key={line.id} className="public-inset flex flex-wrap items-center justify-between gap-3 rounded-control p-3"
              id={'configure-' + line.key}>
              <div className="min-w-36 flex-1">
                <label htmlFor={inputId} className="font-semibold text-heading">{line.name}</label>
                <p className="mt-1 text-sm">{formatKes(line.unitMinor)} per unit / {period}</p>
                <p className="mt-1 text-xs">{!allowed ? 'Requires Warehouse Module access' :
                  line.included === null ? 'Included capacity needs approval' : 'Included ' + line.included + ' · Total ' + line.final}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" aria-label={'Decrease ' + line.label} disabled={disabled || line.quantity === 0}
                  className="size-10 cursor-pointer rounded-control border border-accent/45 disabled:opacity-40"
                  onClick={() => changeQuantity(line.key, line.quantity - 1)}>−</button>
                <input className="w-15 rounded-control border border-accent/55 bg-surface py-2 text-center tabular-nums"
                  type="number" id={inputId} inputMode="numeric" min="0" step="1" value={line.quantity} disabled={disabled}
                  onChange={event => changeQuantity(line.key, event.target.value)} />
                <button type="button" aria-label={'Increase ' + line.label} disabled={trial || !allowed}
                  className="size-10 cursor-pointer rounded-control border border-accent/45 disabled:opacity-40"
                  onClick={() => changeQuantity(line.key, line.quantity + 1)}>+</button>
              </div>
              <p className="w-full text-right text-xs tabular-nums">{formatKes(line.amountMinor)} additional / {period}</p>
            </div>
          })}
        </div>
      </fieldset>
    </div>
  )
}
