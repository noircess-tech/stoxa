import ComingSoon from '../../../components/ComingSoon.jsx'

const capabilities = [
  { icon: 'spaces', name: 'Team spaces', description: 'Give a team or initiative a shared place to work.' },
  { icon: 'work', name: 'Shared resources', description: 'Group resources around the work your team does together.' },
  { icon: 'lock', name: 'Access', description: 'Control who can view or contribute to a space.' },
]

export default function SpacesOverview() {
  return <ComingSoon title="Collaborative spaces are coming soon"
    description="Teams will be able to open and manage shared spaces as collaboration features are released." capabilities={capabilities} />
}
