import WorkspaceIcon from './WorkspaceIcon.jsx'

export default function WorkspaceEmptyState({ icon = 'apps', title, description, children }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-card border border-dashed border-accent/25 bg-surface/70 px-4 py-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-control bg-panel/70 text-accent">
        <WorkspaceIcon name={icon} />
      </span>
      <div className="min-w-36 flex-1">
        <p className="text-sm font-semibold text-heading">{title}</p>
        {description && <p className="mt-1 text-sm leading-relaxed">{description}</p>}
      </div>
      {children}
    </div>
  )
}
