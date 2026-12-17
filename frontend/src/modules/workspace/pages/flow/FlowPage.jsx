import PageHeader from '../../components/PageHeader.jsx'
import FlowOverview from './components/FlowOverview.jsx'

export default function FlowPage() {
  return (
    <div className="space-y-7">
      <PageHeader icon="flow" title="Flow" description="Define how business processes move between people and teams." />
      <FlowOverview />
    </div>
  )
}
