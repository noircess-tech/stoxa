import OrganisationOptionInput from './OrganisationOptionInput.jsx'

const options = ['Retail', 'Wholesale and distribution', 'Manufacturing', 'Hospitality', 'Professional services',
  'Agriculture', 'Healthcare', 'Education', 'Technology', 'Transport and logistics'].map(value => ({ value }))

export default function IndustrySelect(props) {
  return <OrganisationOptionInput {...props} options={options} />
}
