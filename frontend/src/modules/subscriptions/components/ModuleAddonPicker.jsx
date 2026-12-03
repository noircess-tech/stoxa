import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import ModuleIcon from '../../landing/components/ModuleIcon.jsx'
import { eligibleAddons, priceFor } from '../data/subscriptionConfiguration.js'

export default function ModuleAddonPicker({ catalogue, configuration, onChange, trial = false, disabled = false }) {
  const addons = eligibleAddons(catalogue, configuration.planCode)
  if (!addons.length) return null
  const period = configuration.billingCycle === 'ANNUAL' ? 'year' : 'month'

  function changeModule(id, checked) {
    const moduleAddons = checked
      ? [...configuration.moduleAddons, id]
      : configuration.moduleAddons.filter(module => module !== id)
    onChange({ ...configuration, moduleAddons })
  }

  return (
    <fieldset disabled={disabled} className="min-w-0 border-t border-accent/15 pt-3">
      <legend className="pr-2 text-sm font-semibold text-heading">Business module add-ons</legend>
      {trial && <p className="mb-3 text-xs text-body/85">Paid module add-ons during a trial require billing approval.</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {addons.map(addon => {
          const checked = configuration.moduleAddons.includes(addon.id)
          const canAdd = !trial && (addon.released || catalogue.preorders || !catalogue.enabled)
          return (
            <label key={addon.id} id={`configure-${addon.id}`}
              className="flex min-w-0 cursor-pointer gap-3 rounded-control border border-accent/20 bg-surface/45 p-3
                transition-colors hover:border-accent/45 has-checked:border-accent/75 has-checked:bg-accent/14
                has-disabled:cursor-default has-disabled:opacity-60">
              <ModuleIcon icon={addon.icon} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-heading">{addon.name}</span>
                <span className="mt-1 block text-xs tabular-nums">{formatKes(priceFor(addon, configuration.billingCycle))} / {period}</span>
                <span className="mt-1.5 block text-xs leading-relaxed">{addon.description}</span>
              </span>
              <Checkbox aria-label={`Add ${addon.name}`} checked={checked} disabled={!checked && !canAdd}
                onChange={event => changeModule(addon.id, event.target.checked)} />
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
