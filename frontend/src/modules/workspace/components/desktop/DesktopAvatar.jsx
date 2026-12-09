import { useState } from 'react'
import { UserRound } from 'lucide-react'

function AvatarImage({ src, initials }) {
  const [failed, setFailed] = useState(false)
  if (src && !failed) return <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
  return initials || <UserRound size="45%" strokeWidth={1.6} />
}

export default function DesktopAvatar({ name, src, large = false }) {
  const initials = name?.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('').toLocaleUpperCase()
  return <span aria-hidden="true" className={'desktop-avatar' + (large ? ' desktop-avatar-large' : '')}>
    <AvatarImage key={src} src={src} initials={initials} />
  </span>
}
