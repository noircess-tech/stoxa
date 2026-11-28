import { organisationFields } from '../../../../../shared/onboarding/registration.mjs'

export const organisationFieldLengths = {
  name: 200, type: 100, industry: 100, countryCode: 2, businessEmail: 254, businessAddress: 500,
  registrationNumber: 100, taxIdentificationNumber: 100,
}

export function parseOrganisationDraft(values) {
  const errors = {}
  const details = {}
  for (const { name, label, optional } of organisationFields) {
    const value = (values[name] ?? '').trim()
    const limit = organisationFieldLengths[name]
    details[name] = value
    if (!optional && !value) errors[name] = `Enter ${label.toLowerCase()}.`
    else if (limit && value.length > limit) {
      errors[name] = `Use no more than ${limit} characters.`
    }
  }

  details.countryCode = details.countryCode.toUpperCase()
  details.businessEmail = details.businessEmail.toLowerCase()
  if (details.countryCode && !/^[A-Z]{2}$/.test(details.countryCode)) {
    errors.countryCode = 'Enter a two-letter country code, such as KE.'
  }
  if (details.businessEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.businessEmail)) {
    errors.businessEmail = 'Enter a valid business email.'
  }
  const phoneDigits = details.businessPhone.replace(/\D/g, '').length
  if (details.businessPhone && (!/^\+?[\d ()-]+$/.test(details.businessPhone) || phoneDigits < 7 || phoneDigits > 15)) {
    errors.businessPhone = 'Enter a valid business phone number.'
  }
  return { errors, details }
}

export const validateOrganisation = values => parseOrganisationDraft(values).errors
