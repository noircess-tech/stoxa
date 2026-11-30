import ApplicationGrid from '../../../components/applications/ApplicationGrid.jsx'

export default function SystemApplications({ applications }) {
  return (
    <section aria-labelledby="workspace-system-applications" className="space-y-3">
      <h2 id="workspace-system-applications" className="workspace-section-title">System Applications</h2>
      <ApplicationGrid applications={applications} />
    </section>
  )
}
