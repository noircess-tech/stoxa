import Button from '../../../components/ui/Button.jsx'
import { organisationDashboardPath } from '../../../constants/routePaths.js'

export default function NextActionButton({ organisationId, ready, checking, checkAgain }) {
  return ready ? <Button to={organisationDashboardPath(organisationId)}>Go to dashboard</Button> : (
    <Button onClick={checkAgain} disabled={checking}>{checking ? 'Checking status…' : 'Check status'}</Button>
  )
}
