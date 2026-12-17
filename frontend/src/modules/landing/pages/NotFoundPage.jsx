import ErrorState from '../../../components/feedback/ErrorState.jsx'
import Button from '../../../components/ui/Button.jsx'
import { publicPaths } from '../../../constants/routePaths.js'

export default function NotFoundPage() {
  return (
    <ErrorState title="Page not found" description="Check the web address or return to the STOXA homepage."
      headingAs="h1" className="mx-auto max-w-2xl">
      <Button to={publicPaths.home}>Back to home</Button>
    </ErrorState>
  )
}
