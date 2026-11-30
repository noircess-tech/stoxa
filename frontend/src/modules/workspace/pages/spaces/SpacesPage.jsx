import PageHeader from '../../components/PageHeader.jsx'
import SpacesOverview from './components/SpacesOverview.jsx'

export default function SpacesPage() {
  return (
    <div className="space-y-7">
      <PageHeader icon="spaces" title="Spaces" description="Bring colleagues and shared resources together around a team or initiative." />
      <SpacesOverview />
    </div>
  )
}
