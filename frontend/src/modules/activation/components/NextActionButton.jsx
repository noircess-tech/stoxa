import Button from '../../../components/ui/Button.jsx'
import { organisationDashboardPath } from '../../../constants/routePaths.js'

export default function NextActionButton({ organisationId, ready, checking, checkAgain, label = 'Go to dashboard' }) {
  return ready ? <Button to={organisationDashboardPath(organisationId)}>{label}</Button> : (
    <Button onClick={checkAgain} disabled={checking}>{checking ? 'Checking status…' : 'Check status'}</Button>
  )
}
