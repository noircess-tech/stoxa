import { organisationFields } from '../../../../../shared/onboarding/registration.mjs'
import Card from '../../../components/ui/Card.jsx'

const labels = Object.fromEntries(organisationFields.map(({ name, label }) => [name, label]))
const sections = [
  { title: 'Organisation details', fields: ['name', 'type', 'industry', 'countryCode'] },
  { title: 'Business contacts', fields: ['businessEmail', 'businessPhone'] },
  { title: 'Business address', fields: ['businessAddress'] },
  { title: 'Business identifiers', fields: ['registrationNumber', 'taxIdentificationNumber'] },
]

export default function OrganisationSummary({ details }) {
  return (
    <div className="grid min-w-0 gap-3">
      {sections.map(({ title, fields }) => {
        const includedFields = fields.filter(name => details[name])
        if (!includedFields.length) return null

        return (
          <Card as="section" key={title} surface="inset">
            <h2 className="text-base font-bold text-heading">{title}</h2>
            <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {includedFields.map(name => (
                <div key={name} className="min-w-0">
                  <dt className="text-sm text-body">{labels[name]}</dt>
                  <dd className="mt-1 wrap-anywhere font-semibold text-heading">{details[name]}</dd>
                </div>
              ))}
            </dl>
          </Card>
        )
      })}
    </div>
  )
}
