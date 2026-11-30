import WorkspaceIcon from './WorkspaceIcon.jsx'

export default function PageHeader({ icon, title, description, children }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-5">
      <div className="max-w-3xl">
        {icon && <span className="workspace-tile mb-5 grid size-14 place-items-center rounded-2xl text-accent" aria-hidden="true">
          <WorkspaceIcon name={icon} className="size-7" />
        </span>}
        <h1 className="text-[clamp(2.25rem,6vw,3.75rem)] leading-tight font-semibold tracking-[-.05em] text-heading">
          {title}
        </h1>
        {description && <p className="mt-3 max-w-2xl text-base leading-relaxed text-body">{description}</p>}
      </div>
      {children}
    </header>
  )
}
