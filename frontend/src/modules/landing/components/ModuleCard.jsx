import ModuleIcon from './ModuleIcon.jsx'

export default function ModuleCard({ module, heading: Heading = 'h3' }) {
  const { name, description, icon } = module

  return (
    <article className="public-raised h-full rounded-card p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <ModuleIcon icon={icon} />
        <Heading className="text-lg leading-snug font-bold text-heading">{name}</Heading>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-body/90">{description}</p>
    </article>
  )
}
