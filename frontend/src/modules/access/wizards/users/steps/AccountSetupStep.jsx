import FormError from '../../../../../components/forms/FormError.jsx'
import FormField from '../../../../../components/forms/FormField.jsx'
import FormSection from '../../../../../components/forms/FormSection.jsx'
import Input from '../../../../../components/ui/Input.jsx'
import RadioGroup from '../../../../../components/ui/RadioGroup.jsx'
import { maximumUsernameLength, usernameHint } from '../../../../authentication/validation/usernameSchema.js'
import { USER_ONBOARDING_METHODS } from '../../../schemas/userSchemas.js'

export default function AccountSetupStep({ values, errors, onChange, disabled }) {
  return (
    <div className="grid gap-6">
      <FormSection
        title="Account setup"
        description="Configure the user's onboarding method and optional sign-in username."
      >
        <div className="grid gap-5">
          <div className="grid gap-2">
            <RadioGroup
              legend="Invitation and onboarding method"
              name="onboardingMethod"
              options={USER_ONBOARDING_METHODS}
              value={values.onboardingMethod}
              onChange={value => onChange('onboardingMethod', value)}
              disabled={disabled}
              required
            />
            <FormError>{errors.onboardingMethod}</FormError>
          </div>

          <div className="max-w-md">
            <FormField label="Username" optional hint={usernameHint} error={errors.username}>
              {controlProps => (
                <Input
                  {...controlProps}
                  name="username"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={maximumUsernameLength}
                  value={values.username}
                  readOnly={disabled}
                  onChange={event => onChange('username', event.target.value)}
                />
              )}
            </FormField>
          </div>
        </div>
      </FormSection>

      <div className="public-inset rounded-card px-4 py-3 text-sm text-body">
        A newly invited user must complete account activation and any required security verification before obtaining workspace access.
      </div>
    </div>
  )
}
