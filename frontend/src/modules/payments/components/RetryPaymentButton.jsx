import Button from '../../../components/ui/Button.jsx'
import { publicPaths } from '../../../constants/routePaths.js'

export default function RetryPaymentButton({ onRetry, canRetry }) {
  return canRetry ? <Button onClick={onRetry}>Retry payment</Button> : <Button to={publicPaths.signIn}>Sign in to retry</Button>
}
