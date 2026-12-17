import FormSection from '../../../components/forms/FormSection.jsx'

export default function BusinessContactFields({ fields, renderField }) {
  return (
    <FormSection title="Business contacts">
      <div className="registration-fields">{renderField(fields.businessEmail)}{renderField(fields.businessPhone)}</div>
    </FormSection>
  )
}
