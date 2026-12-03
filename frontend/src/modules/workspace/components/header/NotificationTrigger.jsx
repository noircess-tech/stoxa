import { Bell } from 'lucide-react'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import HeaderTrigger from './HeaderTrigger.jsx'

export default function NotificationTrigger() {
  const { workspace: { notifications } } = useWorkspace()
  const unread = Array.isArray(notifications?.items) && Number.isSafeInteger(notifications.unreadCount) ? notifications.unreadCount : 0
  const label = unread > 0 ? 'Open Notifications, ' + unread + ' unread' : 'Open Notifications'
  return (
    <HeaderTrigger id="notifications" label={label}>
      <span className="relative">
        <Bell size={20} strokeWidth={1.6} aria-hidden="true" />
        {unread > 0 && <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-accent" />}
      </span>
    </HeaderTrigger>
  )
}
