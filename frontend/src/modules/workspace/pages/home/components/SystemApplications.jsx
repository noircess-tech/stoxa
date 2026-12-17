import ApplicationGrid from '../../../components/applications/ApplicationGrid.jsx'

export default function SystemApplications({ applications }) {
  return (
    <section aria-labelledby="workspace-system-applications" className="space-y-3">
      <h3 id="workspace-system-applications" className="text-sm font-medium">System Applications</h3>
      <ApplicationGrid applications={applications} />
    </section>
  )
}
