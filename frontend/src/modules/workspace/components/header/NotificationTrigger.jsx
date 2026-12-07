import { Bell } from 'lucide-react'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { useWorkspaceText } from '../../i18n/useWorkspaceText.js'
import HeaderTrigger from './HeaderTrigger.jsx'

export default function NotificationTrigger() {
  const t = useWorkspaceText()
  const { workspace: { notifications } } = useWorkspace()
  const unread = Array.isArray(notifications?.items) && Number.isSafeInteger(notifications.unreadCount) ? notifications.unreadCount : 0
  const label = unread > 0 ? t('openNotifications') + ', ' + unread + ' ' + t('unread') : t('openNotifications')
  return (
    <HeaderTrigger id="notifications" label={label}>
      <span className="relative">
        <Bell size={20} strokeWidth={1.6} aria-hidden="true" />
        {unread > 0 && <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-accent" />}
      </span>
    </HeaderTrigger>
  )
}
