import { mockCheckout, organisationId } from '../../../../tests/fixtures/checkout.js'

export const workspacePath = '/organisations/' + organisationId + '/dashboard'
export const workspaceEndpoint = '/api/organisations/' + organisationId + '/workspace'
export const subscription = {
  planName: 'Starter', status: 'ACTIVE', billingCycle: 'MONTHLY', includedUsers: 5,
  moduleCodes: ['POINT_OF_SALE', 'INVENTORY', 'SALES'],
}

export function workspaceSession(page, options = {}) {
  return mockCheckout(page, { step: 'COMPLETE', subscription, ...options })
}
