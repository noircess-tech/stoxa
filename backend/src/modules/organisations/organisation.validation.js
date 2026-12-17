import { AppError } from '../../utils/AppError.js'

const countryPattern = /^[A-Z]{2}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^\+?[\d ()-]+$/

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function optionalText(value, max) {
  const trimmed = text(value)
  return trimmed === '' ? null : trimmed.slice(0, max)
}

/**
 * Mirrors organisationFields in shared/onboarding/registration.mjs and the
 * payload built by organisationApi.js. registrationNumber and
 * taxIdentificationNumber are optional and only sent when non-empty, so they
 * must not be required here.
 */
export function parseOrganisationRegistration(body) {
  if (typeof body !== 'object' || body === null) {
    throw new AppError('INVALID_REQUEST', 'Send a JSON object with the required fields.', 400)
  }

  const name = text(body.name)
  const type = text(body.type)
  const industry = text(body.industry)
  const countryCode = text(body.countryCode).toUpperCase()
  const businessEmail = text(body.businessEmail).toLowerCase()
  const businessPhone = text(body.businessPhone)
  const businessAddress = text(body.businessAddress)

  const fields = {}

  if (name === '' || name.length > 200) fields.name = 'Enter your organisation name.'
  if (type === '' || type.length > 100) fields.type = 'Choose an organisation type.'
  if (industry === '' || industry.length > 100) fields.industry = 'Choose an industry.'
  if (!countryPattern.test(countryCode)) fields.countryCode = 'Enter a two-letter country code, such as KE.'
  if (!emailPattern.test(businessEmail) || businessEmail.length > 254) {
    fields.businessEmail = 'Enter a valid business email.'
  }

  const digits = businessPhone.replace(/\D/g, '')
  if (!phonePattern.test(businessPhone) || digits.length < 7 || digits.length > 15) {
    fields.businessPhone = 'Enter a valid business phone number.'
  }
  if (businessAddress === '' || businessAddress.length > 500) {
    fields.businessAddress = 'Enter your business address.'
  }

  if (Object.keys(fields).length > 0) {
    throw new AppError('VALIDATION_FAILED', 'Check the highlighted fields.', 400, { details: fields })
  }

  return {
    name,
    type,
    industry,
    countryCode,
    businessEmail,
    businessPhone,
    businessAddress,
    registrationNumber: optionalText(body.registrationNumber, 100),
    taxIdentificationNumber: optionalText(body.taxIdentificationNumber, 100),
  }
}
