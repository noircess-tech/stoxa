import AccountAvatar from './AccountAvatar.jsx'
import BrandIdentity from './BrandIdentity.jsx'
import CommandTrigger from './CommandTrigger.jsx'
import ContinuityTrigger from './ContinuityTrigger.jsx'
import NotificationTrigger from './NotificationTrigger.jsx'

export default function WorkspaceHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-accent/12 bg-canvas shadow-[0_4px_20px_-18px_#2a1e4d]">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-control focus:bg-canvas focus:px-3 focus:py-2">
        Skip to workspace content
      </a>
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:min-h-18 sm:gap-4 sm:px-7">
        <BrandIdentity />
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
          <CommandTrigger />
          <ContinuityTrigger />
          <NotificationTrigger />
          <AccountAvatar />
        </div>
      </div>
    </header>
  )
}
