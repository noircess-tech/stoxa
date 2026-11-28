import { Navigate, useOutletContext } from 'react-router-dom'
import SuccessMessage from '../../../components/feedback/SuccessMessage.jsx'
import Button from '../../../components/ui/Button.jsx'
import { passwordResetPaths, publicPaths } from '../../../constants/routePaths.js'

export default function PasswordResetSuccessPage() {
  const { complete, proof, challenge } = useOutletContext()
  if (!complete) {
    return <Navigate to={proof ? passwordResetPaths.reset : challenge ? passwordResetPaths.verify : passwordResetPaths.request} replace />
  }

  return (
    <>
      <h1 id="password-reset-title" tabIndex={-1} className="section-heading">Password reset</h1>
      <SuccessMessage className="mt-5">Your new password is ready. Use it to sign in to STOXA.</SuccessMessage>
      <Button to={publicPaths.signIn} className="mt-6" replace>Back to sign in</Button>
    </>
  )
}
