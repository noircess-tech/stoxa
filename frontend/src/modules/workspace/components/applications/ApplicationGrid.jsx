import { usePersonalisation } from '../../features/personalisation/usePersonalisation.js'
import ApplicationShortcut from './ApplicationShortcut.jsx'

export default function ApplicationGrid({ applications }) {
  const { preferences: { layout } } = usePersonalisation()
  return (
    <ul className={layout === 'list' ? 'grid gap-2.5' : 'grid auto-rows-fr grid-cols-1 gap-3 min-[430px]:grid-cols-2 lg:grid-cols-4'}
      data-layout={layout}>
      {applications.map(app => (
        <li key={app.id} className="min-w-0"><ApplicationShortcut app={app} layout={layout} /></li>
      ))}
    </ul>
  )
}
