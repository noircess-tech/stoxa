import { Link } from 'react-router-dom'
import { useWorkspaceNavigation } from '../hooks/useWorkspaceNavigation.js'
import WorkspaceIcon from './WorkspaceIcon.jsx'

export default function ComingSoon({ title, description, capabilities, back = '' }) {
  const workspacePath = useWorkspaceNavigation()
  return (
    <section className="workspace-frame grid gap-6 rounded-panel p-5 sm:p-8 lg:grid-cols-[1fr_1fr] lg:gap-12">
      <div className="self-start">
        <h2 className="text-xl font-semibold tracking-tight text-heading">{title}</h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed">{description}</p>
        <Link className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-control px-2 text-sm font-semibold text-accent hover:bg-panel/65"
          to={workspacePath(back)}>
          <WorkspaceIcon name="arrow" className="size-4 rotate-180" />{back ? 'Back to Apps' : 'Back to Home'}
        </Link>
      </div>
      {capabilities && <ul className="divide-y divide-accent/15">
        {capabilities.map(({ icon, name, description: detail }) => (
          <li key={name} className="flex gap-4 py-3 first:pt-0 last:pb-0">
            <span className="workspace-tile grid size-10 shrink-0 place-items-center rounded-control text-accent">
              <WorkspaceIcon name={icon} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-heading">{name}</h3>
              <p className="mt-1 text-sm leading-relaxed">{detail}</p>
            </div>
          </li>
        ))}
      </ul>}
    </section>
  )
}
