import ComingSoon from '../../../components/ComingSoon.jsx'

const capabilities = [
  { icon: 'plus', name: 'Workflow creation', description: 'Define the steps, owners and outcomes of a business process.' },
  { icon: 'flow', name: 'Automation', description: 'Set triggers for routing work and sending updates.' },
  { icon: 'insight', name: 'Workflow activity', description: 'Follow a process as it moves through each step.' },
]

export default function FlowOverview() {
  return <ComingSoon title="Workflow automation is coming soon"
    description="Flow will give your organisation a place to design and manage repeatable workflows." capabilities={capabilities} />
}
