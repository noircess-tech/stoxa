import PageHeader from '../../components/PageHeader.jsx'
import WorkspaceItems from '../../components/WorkspaceItems.jsx'

export default function SpacesPage() {
  return (
    <div className="space-y-7">
      <PageHeader title="Space" description="Shared spaces you can access in this organisation." />
      <WorkspaceItems resource="spaces" />
    </div>
  )
}
