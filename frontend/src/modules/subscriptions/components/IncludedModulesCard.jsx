import { useId } from 'react'
import Card from '../../../components/ui/Card.jsx'
import { ModuleGlyph } from '../../landing/components/ModuleIcon.jsx'
import { modules } from '../../landing/data/modules.js'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'

export function usePublishedPlanModules() {
  const { selectedPlan, plans } = useSubscription()
  const availableCodes = selectedPlan?.moduleCodes ?? plans.find(plan => plan.code === selectedPlan?.code)?.moduleCodes
  if (!Array.isArray(availableCodes)) return []
  return modules.map(module => ({ ...module, code: module.name.toUpperCase().replaceAll(' ', '_') }))
    .filter(module => availableCodes.includes(module.code))
}

export default function IncludedModulesCard({ includedModules }) {
  const headingId = useId()
  if (!includedModules.length) return null

  return (
    <Card as="section" surface="inset" aria-labelledby={headingId}>
      <h2 id={headingId} className="text-lg font-bold tracking-tight text-heading">Included modules</h2>
      <ul className="mt-3 grid gap-2 min-[380px]:grid-cols-2">
        {includedModules.map(module => (
          <li key={module.code} className="flex min-w-0 items-center gap-2 rounded-lg border border-accent/20 bg-panel/45 px-2 py-2.5 sm:gap-3 sm:px-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-surface text-heading">
              <ModuleGlyph icon={module.icon} />
            </span>
            <span className="min-w-0 text-sm leading-snug font-semibold text-heading">{module.name}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
