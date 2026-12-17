import { useId } from 'react'
import { Link } from 'react-router-dom'
import FormError from '../../../components/forms/FormError.jsx'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import { legalPaths } from '../../../constants/routePaths.js'
import { isOnboardingPreview } from '../../onboarding-preview/previewConfig.js'

export default function TermsCheckbox({ checked, pending, error, onChange }) {
  const titleId = useId()
  const errorId = titleId + '-error'

  return (
    <div className="terms-field">
      <div className="terms-control">
        <Checkbox name="termsAccepted" checked={checked} required disabled={pending} aria-invalid={Boolean(error)}
          aria-labelledby={titleId} aria-describedby={error ? errorId : undefined}
          onChange={event => onChange(event.target.checked)} />
        <span id={titleId}>
          {isOnboardingPreview ? 'I’m ready to continue with sample details.' : (
            <>
              I agree to the <Link to={legalPaths.terms} target="_blank" rel="noreferrer" className="underline underline-offset-2">Terms and Conditions</Link>{' '}
              and acknowledge the <Link to={legalPaths.privacy} target="_blank" rel="noreferrer" className="underline underline-offset-2">Privacy Policy</Link>.
            </>
          )}
        </span>
      </div>
      <FormError id={errorId}>{error}</FormError>
    </div>
  )
}
