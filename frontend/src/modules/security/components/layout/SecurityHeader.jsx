export default function SecurityHeader({ title, description, action = null }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-heading sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-body">{description}</p>}
      </div>
      {action}
    </header>
  )
}
