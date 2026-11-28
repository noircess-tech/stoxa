import { organisationFields } from '../../../../../shared/onboarding/registration.mjs'
import FormSection from '../../../components/forms/FormSection.jsx'
import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import EmailInput from '../../authentication/components/EmailInput.jsx'
import PhoneInput from '../../authentication/components/PhoneInput.jsx'
import { organisationFieldLengths, validateOrganisation } from '../validation/organisationSchema.js'
import BusinessAddressFields from './BusinessAddressFields.jsx'
import BusinessContactFields from './BusinessContactFields.jsx'
import BusinessIdentifiersFields from './BusinessIdentifiersFields.jsx'
import CountrySelect from './CountrySelect.jsx'
import IndustrySelect from './IndustrySelect.jsx'
import OrganisationNameField from './OrganisationNameField.jsx'
import OrganisationTypeSelect from './OrganisationTypeSelect.jsx'

const controls = { name: OrganisationNameField, type: OrganisationTypeSelect, industry: IndustrySelect,
  countryCode: CountrySelect, businessEmail: EmailInput, businessPhone: PhoneInput }
const fields = Object.fromEntries(organisationFields.map(field => [field.name, {
  ...field, inputComponent: controls[field.name], maxLength: organisationFieldLengths[field.name],
  hint: field.name === 'countryCode' ? 'Select a suggestion or enter a two-letter code.' : undefined,
}]))

function renderOrganisationFields(renderField) {
  return (
    <div className="grid gap-6">
      <FormSection title="Organisation details">
        <div className="registration-fields">{['name', 'type', 'industry', 'countryCode'].map(name => renderField(fields[name]))}</div>
      </FormSection>
      <BusinessContactFields fields={fields} renderField={renderField} />
      <BusinessAddressFields field={fields.businessAddress} renderField={renderField} />
      <BusinessIdentifiersFields fields={fields} renderField={renderField} />
    </div>
  )
}

export default function OrganisationForm({ initialValues, backTo, onSubmit }) {
  return <RegistrationForm renderFields={renderOrganisationFields} validate={validateOrganisation}
    initialValues={initialValues} backTo={backTo} submitLabel="Review details" onSubmit={onSubmit} />
}
