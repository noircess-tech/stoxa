import { useParams } from 'react-router-dom'
import Spinner from '../../../components/ui/Spinner.jsx'
import { useAuth } from '../../../context/AuthContext.jsx'
import { readWorkspaceTheme, workspacePreferenceKey } from '../features/personalisation/usePersonalisation.js'
import '../layouts/workspace.css'

export default function WorkspaceLoading() {
  const { organisationId } = useParams()
  const { state: { account } } = useAuth()
  const theme = readWorkspaceTheme(workspacePreferenceKey(organisationId, account?.email))
  return (
    <main className="workspace-shell grid min-h-dvh place-items-center bg-canvas px-5 text-body" data-theme={theme}>
      <div className="workspace-frame w-full max-w-md space-y-4 rounded-panel p-7">
        <h1 className="text-2xl font-semibold text-heading">Loading your workspace</h1>
        <p role="status" className="flex items-center gap-3 text-sm">
          <Spinner label={null} /> Checking organisation access…
        </p>
      </div>
    </main>
  )
}
