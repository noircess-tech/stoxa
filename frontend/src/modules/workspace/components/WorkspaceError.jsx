import { useDevice } from '../../../components/device/useDevice.js'
import Button from '../../../components/ui/Button.jsx'
import { publicPaths } from '../../../constants/routePaths.js'
import WorkspaceIcon from './WorkspaceIcon.jsx'

const states = {
  'activation-required': ['Workspace activation pending', 'The workspace opens once the organisation is activated.'],
  forbidden: ['Workspace access denied', 'Your account needs access to this organisation.'],
  unavailable: ['Workspace details unavailable', 'Try loading your workspace again.'],
}

export default function WorkspaceError({ status, onRetry }) {
  const { isOnline } = useDevice()
  const [title, description] = states[status] ?? states.unavailable
  return (
    <main className="workspace-shell grid min-h-dvh place-items-center bg-canvas px-5 text-body">
      <section className="workspace-frame w-full max-w-md rounded-panel p-7">
        <span className="workspace-tile grid size-12 place-items-center rounded-control text-accent">
          <WorkspaceIcon name={status === 'unavailable' ? 'organisation' : 'lock'} />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-heading">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed">{description}</p>
        {onRetry && !isOnline && <p role="status" className="mt-4 text-sm">Reconnect to the internet to try again.</p>}
        {onRetry && <Button variant="secondary" className="mt-5" disabled={!isOnline} onClick={onRetry}>Check again</Button>}
        {status === 'forbidden' && <Button variant="secondary" className="mt-5" to={publicPaths.home}>Go to STOXA</Button>}
      </section>
    </main>
  )
}
