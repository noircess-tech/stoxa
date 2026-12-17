import PageHeader from '../../components/PageHeader.jsx'
import WorkspaceItems from '../../components/WorkspaceItems.jsx'

export default function MyWorkPage() {
  return (
    <div className="space-y-7">
      <PageHeader title="Work" description="Your assignments and approvals across STOXA." />
      <WorkspaceItems resource="work" />
    </div>
  )
}
