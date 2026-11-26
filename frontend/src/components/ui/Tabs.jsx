import { useId, useState } from 'react'

export default function Tabs({ label, tabs, initialTab }) {
  const id = useId()
  const [activeId, setActiveId] = useState(initialTab)
  const selected = tabs.find(tab => tab.id === activeId) ?? tabs[0]

  function navigate(event, index) {
    const last = tabs.length - 1
    const destinations = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      Home: 0,
      End: last,
    }
    if (!Object.hasOwn(destinations, event.key)) return
    const next = destinations[event.key]

    event.preventDefault()
    setActiveId(tabs[next].id)
    event.currentTarget.parentElement.children[next].focus()
  }

  if (!selected) return null

  return (
    <>
      <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
        {tabs.map((tab, index) => (
          <button key={tab.id} type="button" role="tab" id={`${id}-tab-${tab.id}`}
            aria-selected={tab.id === selected.id} aria-controls={`${id}-panel-${tab.id}`}
            tabIndex={tab.id === selected.id ? 0 : -1} onClick={() => setActiveId(tab.id)}
            onKeyDown={event => navigate(event, index)}
            className="min-h-11 rounded-control border border-accent/40 px-3 text-sm font-bold text-body hover:bg-raised aria-selected:bg-accent aria-selected:text-on-accent">
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map(tab => (
        <div key={tab.id} role="tabpanel" id={`${id}-panel-${tab.id}`} aria-labelledby={`${id}-tab-${tab.id}`}
          hidden={tab.id !== selected.id} tabIndex={0} className="mt-4">
          {tab.content}
        </div>
      ))}
    </>
  )
}
