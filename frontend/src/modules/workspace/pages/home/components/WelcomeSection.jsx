import { useWorkspace } from '../../../hooks/useWorkspace.js'
import { useWorkspaceMembership } from '../../../hooks/useWorkspaceMembership.js'
import { greeting } from '../../../utils/greeting.js'

export default function WelcomeSection() {
  const { organisation, department, role, branch } = useWorkspaceMembership()
  const { account } = useWorkspace()
  const context = [department || organisation, role, branch]
    .filter(value => typeof value === 'string' && value.trim()).join(' · ')
  return (
    <header>
      <p className="text-sm font-medium wrap-anywhere text-(--muted)">{context}</p>
      <h1 className="mt-2 text-[clamp(2rem,5vw,2.5rem)] leading-tight font-semibold tracking-[-.045em] wrap-anywhere text-heading">
        {greeting(account?.firstName)}
      </h1>
    </header>
  )
}
