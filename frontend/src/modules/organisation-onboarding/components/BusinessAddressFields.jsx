import FormSection from '../../../components/forms/FormSection.jsx'

function AddressInput(props) {
  return <textarea {...props} className="stoxa-input min-h-24 resize-y" rows={3} />
}

export default function BusinessAddressFields({ field, renderField }) {
  return <FormSection title="Business address">{renderField({ ...field, inputComponent: AddressInput })}</FormSection>
}
