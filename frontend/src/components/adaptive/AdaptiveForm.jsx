export default function AdaptiveForm({ children, actions, onSubmit, busy = false, columns = 2, className = '' }) {
  return <form onSubmit={onSubmit} aria-busy={busy} className={'space-y-4 min-w-0 ' + className}>
    <fieldset disabled={busy} className={'grid min-w-0 gap-4 ' + (columns === 2 ? 'md:grid-cols-2' : 'grid-cols-1')}>{children}</fieldset>
    {actions && <div className="flex flex-wrap items-center justify-end gap-2">{actions}</div>}
  </form>
}
