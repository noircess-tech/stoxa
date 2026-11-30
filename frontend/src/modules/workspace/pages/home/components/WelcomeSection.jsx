import { Link } from 'react-router-dom'
import { useAuth } from '../../../../../context/AuthContext.jsx'
import { useWorkspace } from '../../../hooks/useWorkspace.js'
import { useWorkspaceNavigation } from '../../../hooks/useWorkspaceNavigation.js'
import WorkspaceIcon from '../../../components/WorkspaceIcon.jsx'
import { greeting } from '../../../utils/greeting.js'

export default function WelcomeSection({ children }) {
  const { workspace: { organisation, subscription } } = useWorkspace()
  const { state: { account } } = useAuth()
  const path = useWorkspaceNavigation()
  return (
    <header className="workspace-welcome relative isolate overflow-hidden rounded-panel p-6 sm:px-9 sm:py-9">
      <div className="workspace-orbit pointer-events-none absolute inset-y-0 right-0 -z-10 w-[42%]" aria-hidden="true" />
      <div className="max-w-3xl">
        <p className="inline-flex max-w-full items-center gap-2 text-sm font-semibold text-stoxa-indigo">
          <WorkspaceIcon name="organisation" className="size-4 shrink-0" />
          <span className="wrap-anywhere">{organisation.name}</span>
        </p>
        <h1 className="mt-2 text-[clamp(2.1rem,6vw,4rem)] leading-[1.04] font-semibold tracking-[-.06em] break-words text-heading">
          {greeting(account?.firstName)}
        </h1>
        <p className="mt-3 max-w-lg text-sm leading-relaxed sm:text-base">Open your applications and make this workspace your own.</p>
        <Link to={path('subscription')} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-semibold text-stoxa-indigo hover:underline"
          aria-label="View subscription">
          {subscription.planName} plan <WorkspaceIcon name="arrow" className="size-4" />
        </Link>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2.5">{children}</div>
    </header>
  )
}
