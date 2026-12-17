import ErrorState from '../components/feedback/ErrorState.jsx'
import Button from '../components/ui/Button.jsx'
import { publicPaths } from '../constants/routePaths.js'

export default function Unauthorized() {
  return (
    <ErrorState title="Access denied" description="Your account does not have access to this page."
      headingAs="h1" className="mx-auto max-w-2xl">
      <Button to={publicPaths.signIn}>Sign in</Button>
      <Button to={publicPaths.home} variant="secondary">Back to home</Button>
    </ErrorState>
  )
}
