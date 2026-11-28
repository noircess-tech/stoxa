import OrganisationOptionInput from './OrganisationOptionInput.jsx'

const options = ['Sole proprietorship', 'Partnership', 'Limited company', 'Cooperative', 'Non-profit organisation']
  .map(value => ({ value }))

export default function OrganisationTypeSelect(props) {
  return <OrganisationOptionInput {...props} options={options} />
}
