import { m, useReducedMotion } from 'framer-motion'
import { usePersonalisation } from '../../features/personalisation/usePersonalisation.js'
import ApplicationShortcut from './ApplicationShortcut.jsx'

export default function ApplicationGrid({ applications, pinned = false }) {
  const { preferences: { layout, reduceMotion }, moveFavourite } = usePersonalisation()
  const reduced = useReducedMotion() || reduceMotion
  const list = pinned ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5' :
    layout === 'list' ? 'grid gap-2' : 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 xl:gap-4'
  return (
    <ul className={list} data-layout={layout}>
      {applications.map(app => (
        <m.li key={app.id} layout={pinned && !reduced ? 'position' : false} transition={{ duration: 0.18, ease: 'easeOut' }}
          className="min-w-0" onDragOver={pinned ? event => event.preventDefault() : undefined}
          onDrop={pinned ? event => {
            event.preventDefault()
            const source = event.dataTransfer.getData('application/x-stoxa-pin')
            if (source) moveFavourite(source, app.id)
          } : undefined}>
          <ApplicationShortcut app={app} pinned={pinned} />
        </m.li>
      ))}
    </ul>
  )
}
