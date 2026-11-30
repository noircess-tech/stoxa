import PageHeader from '../../components/PageHeader.jsx'
import MyWorkOverview from './components/MyWorkOverview.jsx'

export default function MyWorkPage() {
  return (
    <div className="space-y-7">
      <PageHeader icon="work" title="My Work" description="A personal view of your tasks, approvals and assignments across STOXA." />
      <MyWorkOverview />
    </div>
  )
}
