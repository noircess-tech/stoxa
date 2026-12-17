import { registrationIndustries } from '../data/industries.js'
import OrganisationOptionInput from './OrganisationOptionInput.jsx'

const options = registrationIndustries.map(value => ({ value }))

export default function IndustrySelect(props) {
  return <OrganisationOptionInput {...props} options={options} />
}
