import { useWorkspace } from '../../hooks/useWorkspace.js'
import { accountName } from '../../utils/greeting.js'
import { useWorkspaceText } from '../../i18n/useWorkspaceText.js'
import WorkspaceIcon from '../WorkspaceIcon.jsx'
import HeaderTrigger from './HeaderTrigger.jsx'
import { adminPhotoSource } from '../../../administration/account/adminPhotoSource.js'
import { useState } from 'react'

function AvatarContent({ src, initials }) {
  const [failed, setFailed] = useState(false)
  return src && !failed
    ? <img src={src} alt="" className="size-full rounded-full object-cover" onError={() => setFailed(true)} />
    : initials || <WorkspaceIcon name="account" />
}

export default function AccountAvatar() {
  const t = useWorkspaceText()
  const { account } = useWorkspace()
  const initials = accountName(account).split(/\s+/).filter(Boolean).slice(0, 2)
    .map(word => Array.from(word)[0]).join('').toLocaleUpperCase()
  return (
    <HeaderTrigger id="account" label={t('openAccount')}>
      <span className="workspace-tile grid size-9 place-items-center rounded-full font-semibold text-heading" aria-hidden="true">
        <AvatarContent key={adminPhotoSource(account)} src={adminPhotoSource(account)} initials={initials} />
      </span>
    </HeaderTrigger>
  )
}
