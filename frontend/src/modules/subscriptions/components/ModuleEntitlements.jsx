import Card from '../../../components/ui/Card.jsx'
import ModuleIcon from '../../landing/components/ModuleIcon.jsx'
import { modules } from '../../landing/data/modules.js'

export default function ModuleEntitlements({ moduleCodes, active }) {
  const included = new Set(moduleCodes)
  const available = active ? modules.filter(module => included.has(module.name.toUpperCase().replaceAll(' ', '_'))) : []
  if (!available.length) return (
    <p className="mt-3 text-sm text-body">
      {active ? 'No module access has been assigned to this workspace.' : 'Module access is available with an active subscription.'}
    </p>
  )

  return (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {available.map(({ name, icon, description }) => (
        <Card as="li" key={name} surface="inset" className="flex items-start gap-3 sm:p-4">
          <ModuleIcon icon={icon} />
          <div className="min-w-0">
            <h3 className="font-bold text-heading">{name}</h3>
            <p className="mt-1 text-sm leading-relaxed text-body">{description}</p>
          </div>
        </Card>
      ))}
    </ul>
  )
}
