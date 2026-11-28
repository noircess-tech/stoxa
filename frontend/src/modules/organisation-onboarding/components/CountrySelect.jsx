import OrganisationOptionInput from './OrganisationOptionInput.jsx'

const names = new Intl.DisplayNames(['en'], { type: 'region' })
const options = ['KE', 'UG', 'TZ', 'RW', 'BI', 'ET', 'SS', 'SO', 'CD'].map(value => ({ value, label: names.of(value) }))

export default function CountrySelect(props) {
  return <OrganisationOptionInput {...props} options={options} autoCapitalize="characters" spellCheck={false} />
}
