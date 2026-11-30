import Spinner from '../../../components/ui/Spinner.jsx'

export default function WorkspaceLoading() {
  return (
    <main className="organisation-workspace grid min-h-dvh place-items-center bg-canvas px-5 text-body">
      <div className="workspace-frame w-full max-w-md space-y-4 rounded-panel p-7">
        <h1 className="text-2xl font-semibold text-heading">Loading your workspace</h1>
        <p role="status" className="flex items-center gap-3 text-sm">
          <Spinner label={null} /> Checking organisation access…
        </p>
      </div>
    </main>
  )
}
