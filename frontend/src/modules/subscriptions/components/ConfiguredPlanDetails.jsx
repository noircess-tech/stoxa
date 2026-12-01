import { eligibleAddons } from '../data/subscriptionConfiguration.js'

export default function ConfiguredPlanDetails({ catalogue, plan, expandable = true }) {
  const items = [
    ['Users', plan.capacity.users], ['Branches', plan.capacity.branches],
    ...(plan.capacity.warehouses === null ? [] : [['Warehouses', plan.capacity.warehouses]]),
    ['POS registers', plan.capacity.registers], ['Business modules', plan.moduleCodes.length],
  ]
  const count = eligibleAddons(catalogue, plan.code).length
  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-2 gap-2 text-sm">
        {items.map(([label, number]) => <div key={label} className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-2 rounded-lg bg-surface/75 px-2.5 py-2">
          <dt>{label}</dt><dd className="font-bold tabular-nums text-heading">{number}</dd>
        </div>)}
      </dl>
      {expandable && <details className="rounded-control border border-accent/25 p-2.5">
        <summary className="cursor-pointer text-sm font-semibold text-heading">Included Business Modules</summary>
        <ul className="mt-2 grid gap-1 text-sm">
          {catalogue.modules.filter(module => plan.moduleCodes.includes(module.code)).map(module =>
            <li key={module.code}>{module.name}{!module.released && <span className="text-xs"> · Forthcoming</span>}</li>)}
        </ul>
      </details>}
      <p className="text-sm">{count ? count + ' optional Module Add-on' + (count === 1 ? '' : 's') : 'Complete Business Module access'} · Expandable capacity</p>
    </div>
  )
}
