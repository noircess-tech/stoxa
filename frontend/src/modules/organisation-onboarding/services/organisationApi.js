import { getJson, postJson } from '../../../services/apiClient.js'

const unavailableMessage = 'We couldn’t confirm your organisation registration. Your details are saved on this screen. Please try again.'

function publicLabel(value, prefix) {
  return typeof value === 'string' && new RegExp(`^${prefix}-[A-Z0-9]{8}$`).test(value) ? value : null
}

export async function registerOrganisation(details, csrfToken) {
  const { registrationNumber, taxIdentificationNumber, ...requiredDetails } = details
  const payload = { ...requiredDetails }
  if (registrationNumber) payload.registrationNumber = registrationNumber
  if (taxIdentificationNumber) payload.taxIdentificationNumber = taxIdentificationNumber

  let response
  try {
    response = await postJson('/api/organisations', payload, { csrfToken, sessionRequired: true })
  } catch {
    throw new Error(unavailableMessage)
  }

  const result = await response.json().catch(() => null)

  if (response.status === 401 || response.status === 403) {
    throw new Error('Your setup session is no longer authorised. Sign in again to continue.')
  }
  if (response.status === 429) {
    throw new Error('Too many attempts. Wait a moment before trying again.')
  }
  if ((response.status === 400 || response.status === 409) && typeof result?.message === 'string' && result.message.trim()) {
    throw new Error(result.message)
  }
  if (response.status !== 201 || typeof result?.organisationId !== 'string' || !result.organisationId.trim() ||
      result.membership?.role !== 'OWNER' || result.membership.status !== 'ACTIVE' ||
      result.onboarding?.nextStep !== 'CHOOSE_PLAN') {
    throw new Error(unavailableMessage)
  }
  return {
    organisationId: result.organisationId,
    publicId: publicLabel(result.publicId, 'ORG'),
    tenantId: publicLabel(result.tenantId, 'TNT'),
    membershipPublicId: publicLabel(result.membership.publicId, 'MBR'),
  }
}

export async function getOrganisationOnboarding(organisationId, { signal } = {}) {
  const response = await getJson(`/api/organisations/${encodeURIComponent(organisationId)}/onboarding`, {
    signal,
    cache: 'no-store',
    sessionRequired: true,
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || typeof result?.nextStep !== 'string' || !result.nextStep) {
    throw Object.assign(new Error('We couldn’t refresh your onboarding status.'), { status: response.status })
  }
  return result
}
