import WorkspaceEmptyState from '../../components/WorkspaceEmptyState.jsx'
import { useWorkspace } from '../../hooks/useWorkspace.js'

export default function NotificationPanel() {
  const { workspace: { notifications } } = useWorkspace()
  if (!Array.isArray(notifications?.items)) return <WorkspaceEmptyState icon="notifications" title="Notifications unavailable"
    description="Organisation updates will appear here when the notification service is connected." />
  const items = notifications.items.filter(item => typeof item?.id === 'string' && typeof item.title === 'string')
  if (!items.length) return <WorkspaceEmptyState icon="notifications" title="No notifications" />
  return (
    <ul className="divide-y divide-(--workspace-divider)">
      {items.map(item => <li key={item.id} className="py-3">
        <p className="font-semibold wrap-anywhere text-heading">{item.title}</p>
        {typeof item.description === 'string' && <p className="mt-1 text-sm wrap-anywhere">{item.description}</p>}
      </li>)}
    </ul>
  )
}
