import ComingSoon from '../../../components/ComingSoon.jsx'

const capabilities = [
  { icon: 'work', name: 'Assignments', description: 'See work assigned to you and the deadlines that come with it.' },
  { icon: 'account', name: 'Approvals', description: 'Review requests that need a decision from you.' },
  { icon: 'flow', name: 'Progress', description: 'Track open and completed work in one place.' },
]

export default function MyWorkOverview() {
  return <ComingSoon title="Work management is coming soon"
    description="Tasks and approvals will appear here when work management is released." capabilities={capabilities} />
}
