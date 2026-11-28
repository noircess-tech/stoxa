import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../components/ui/Button.jsx'
import { useLogout } from '../hooks/useLogout.js'

export default function SignOutButton() {
  const { logout, submitting, error } = useLogout()

  return (
    <div className="grid justify-items-start gap-2">
      <Button variant="secondary" disabled={submitting} onClick={logout}>
        {submitting ? 'Signing out…' : 'Sign out'}
      </Button>
      <ErrorMessage>{error}</ErrorMessage>
    </div>
  )
}
