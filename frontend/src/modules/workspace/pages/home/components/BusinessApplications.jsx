import ApplicationGrid from '../../../components/applications/ApplicationGrid.jsx'
import WorkspaceEmptyState from '../../../components/WorkspaceEmptyState.jsx'

export default function BusinessApplications({ applications }) {
  return (
    <section aria-labelledby="workspace-business-applications" className="space-y-3">
      <h3 id="workspace-business-applications" className="text-sm font-medium">Business Applications</h3>
      {applications.length ? <ApplicationGrid applications={applications} /> : (
        <WorkspaceEmptyState title="No business applications available" description="View your subscription to see which modules your plan includes." />
      )}
    </section>
  )
}
