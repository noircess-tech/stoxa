export default function LandingTabList({ id, label, tabs, activeId, onChange, underline = false }) {
  function moveFocus(event) {
    const index = tabs.findIndex(tab => tab.id === activeId)
    const nextIndex = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key]

    if (nextIndex === undefined) return
    event.preventDefault()
    onChange(tabs[nextIndex].id)
    event.currentTarget.querySelectorAll('[role="tab"]')[nextIndex]?.focus()
  }

  return (
    <div role="tablist" aria-label={label} onKeyDown={moveFocus} className="flex gap-2 overflow-x-auto px-1 py-2">
      {tabs.map(tab => {
        const selected = activeId === tab.id
        return (
          <button key={tab.id} type="button" id={id + '-' + tab.id} role="tab" aria-controls={id + '-panel'}
            aria-selected={selected} tabIndex={selected ? 0 : -1} onClick={() => onChange(tab.id)}
            className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center px-4
              text-sm font-semibold whitespace-nowrap motion-safe:transition-colors
              focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent
              ${underline ? 'border-b-2 ' + (selected ? 'border-accent text-heading' : 'border-transparent text-body hover:text-heading')
                : 'rounded-full border ' + (selected ? 'border-accent bg-accent text-on-accent' : 'border-accent/15 bg-surface text-body hover:border-accent/40 hover:text-heading')}`}>
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
