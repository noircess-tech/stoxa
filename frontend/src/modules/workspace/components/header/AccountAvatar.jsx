import { useWorkspace } from '../../hooks/useWorkspace.js'
import { accountName } from '../../utils/greeting.js'
import WorkspaceIcon from '../WorkspaceIcon.jsx'
import HeaderTrigger from './HeaderTrigger.jsx'

export default function AccountAvatar() {
  const { account } = useWorkspace()
  const initials = accountName(account).split(/\s+/).filter(Boolean).slice(0, 2)
    .map(word => Array.from(word)[0]).join('').toLocaleUpperCase()
  return (
    <HeaderTrigger id="account" label="Open Account">
      <span className="workspace-tile grid size-9 place-items-center rounded-full font-semibold text-heading" aria-hidden="true">
        {initials || <WorkspaceIcon name="account" />}
      </span>
    </HeaderTrigger>
  )
}
