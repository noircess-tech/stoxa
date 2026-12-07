import { useParams } from 'react-router-dom'
import Spinner from '../../../components/ui/Spinner.jsx'
import { useAuth } from '../../../context/AuthContext.jsx'
import { readWorkspaceAppearance, workspacePreferenceKey } from '../features/personalisation/usePersonalisation.js'
import '../layouts/workspace.css'

export default function WorkspaceLoading() {
  const { organisationId } = useParams()
  const { state: { account } } = useAuth()
  const appearance = readWorkspaceAppearance(workspacePreferenceKey(organisationId, account?.email))
  return (
    <main className="workspace-shell grid min-h-dvh place-items-center bg-canvas px-5 text-body"
      data-theme={appearance.theme} data-surface={appearance.surface}
      data-transparency={appearance.transparency} data-density={appearance.density}
      data-contrast={appearance.contrast} data-language={appearance.language}>
      <div className="workspace-frame w-full max-w-md space-y-4 rounded-panel p-7">
        <h1 className="text-2xl font-semibold text-heading">Loading your workspace</h1>
        <p role="status" className="flex items-center gap-3 text-sm">
          <Spinner label={null} /> Checking organisation access…
        </p>
      </div>
    </main>
  )
}
