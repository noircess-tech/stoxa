import FormField from '../../../../../components/forms/FormField.jsx'
import FormSection from '../../../../../components/forms/FormSection.jsx'
import Input from '../../../../../components/ui/Input.jsx'
import EmailInput from '../../../../authentication/components/EmailInput.jsx'
import PhoneInput from '../../../../authentication/components/PhoneInput.jsx'

export default function PersonalDetailsStep({ values, errors, onChange, disabled }) {
  return (
    <FormSection
      title="Personal details"
      description="Enter the user's personal information for their organisation membership."
    >
      <div className="registration-fields">
        <FormField label="First name" error={errors.firstName}>
          {controlProps => (
            <Input
              {...controlProps}
              name="firstName"
              autoComplete="given-name"
              value={values.firstName}
              readOnly={disabled}
              required
              onChange={event => onChange('firstName', event.target.value)}
            />
          )}
        </FormField>

        <FormField label="Last name" error={errors.lastName}>
          {controlProps => (
            <Input
              {...controlProps}
              name="lastName"
              autoComplete="family-name"
              value={values.lastName}
              readOnly={disabled}
              required
              onChange={event => onChange('lastName', event.target.value)}
            />
          )}
        </FormField>

        <FormField label="Email address" error={errors.email}>
          {controlProps => (
            <EmailInput
              {...controlProps}
              name="email"
              value={values.email}
              readOnly={disabled}
              required
              onChange={event => onChange('email', event.target.value)}
            />
          )}
        </FormField>

        <FormField label="Phone number" error={errors.phoneNumber}>
          {controlProps => (
            <PhoneInput
              {...controlProps}
              name="phoneNumber"
              value={values.phoneNumber}
              readOnly={disabled}
              required
              onChange={event => onChange('phoneNumber', event.target.value)}
            />
          )}
        </FormField>
      </div>
    </FormSection>
  )
}
