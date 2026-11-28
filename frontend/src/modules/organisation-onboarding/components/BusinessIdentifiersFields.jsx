import FormSection from '../../../components/forms/FormSection.jsx'

export default function BusinessIdentifiersFields({ fields, renderField }) {
  return (
    <FormSection title="Business identifiers">
      <div className="registration-fields">{renderField(fields.registrationNumber)}{renderField(fields.taxIdentificationNumber)}</div>
    </FormSection>
  )
}
