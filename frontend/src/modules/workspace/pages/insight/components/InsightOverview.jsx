import ComingSoon from '../../../components/ComingSoon.jsx'

const capabilities = [
  { icon: 'insight', name: 'Reporting', description: 'Review performance using data from available business modules.' },
  { icon: 'apps', name: 'Metrics', description: 'Track the measures that matter to your organisation.' },
  { icon: 'search', name: 'Exploration', description: 'Investigate changes across periods and business areas.' },
]

export default function InsightOverview() {
  return <ComingSoon title="Analytics is coming soon"
    description="Reports and metrics will appear here as the relevant business modules are released." capabilities={capabilities} />
}
