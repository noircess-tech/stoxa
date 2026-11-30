import PageHeader from '../../components/PageHeader.jsx'
import InsightOverview from './components/InsightOverview.jsx'

export default function InsightPage() {
  return (
    <div className="space-y-7">
      <PageHeader icon="insight" title="Insight" description="A view of business performance across your STOXA applications." />
      <InsightOverview />
    </div>
  )
}
