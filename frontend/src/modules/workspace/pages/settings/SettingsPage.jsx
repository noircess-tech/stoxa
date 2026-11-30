import PageHeader from '../../components/PageHeader.jsx'
import PersonalisationPanel from '../../features/personalisation/PersonalisationPanel.jsx'

export default function SettingsPage() {
  return (
    <div className="space-y-7">
      <PageHeader icon="settings" title="Settings" description="Choose how your STOXA workspace looks on this device." />
      <section className="workspace-frame max-w-2xl rounded-panel p-5 sm:p-7">
        <h2 className="mb-4 text-xl font-semibold text-heading">Workspace appearance</h2>
        <PersonalisationPanel />
      </section>
    </div>
  )
}
