import { expect, test } from '@playwright/test'
import { URL } from 'node:url'
import { mockCheckout } from './fixtures/checkout.js'

const internalOrganisationId = '019b36b0-42ad-7a12-9f23-4c05c913a11a'
const accountPublicId = 'ACC-MN34OP56'
const organisationPublicId = 'ORG-AB12CD34'
const tenantId = 'TNT-EF56GH78'
const membershipPublicId = 'MBR-IJ90KL12'
const dashboardPath = `/organisations/${internalOrganisationId}/dashboard`
const activeSubscription = {
  planName: 'Starter', status: 'ACTIVE', billingCycle: 'MONTHLY', includedUsers: 5,
  moduleCodes: ['POINT_OF_SALE', 'INVENTORY', 'SALES'],
}

function organisationRequests(page) {
  const paths = []
  page.on('request', request => {
    const path = new URL(request.url()).pathname
    if (path.startsWith('/api/organisations/')) paths.push(path)
  })
  return paths
}

async function fillAccount(page) {
  for (const [label, value] of [
    ['First name', 'Test'], ['Username', 'test.owner'], ['Last name', 'Owner'],
    ['Email address', 'owner@example.test'], ['Phone number', '+254712345678'],
    ['Create password', 'ExamplePassword1!'], ['Confirm password', 'ExamplePassword1!'],
  ]) await page.getByLabel(label, { exact: true }).fill(value)
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Create Account', exact: true }).click()
}

async function fillOrganisation(page) {
  for (const [label, value] of [
    ['Organisation name', 'Test organisation'], ['Organisation type', 'Limited company'],
    ['Industry', 'Retail'], ['Country code', 'KE'],
    ['Business email', 'ops@example.test'], ['Business phone', '+254712345678'],
    ['Business address', 'Test address, Nairobi'],
  ]) await page.getByLabel(label, { exact: true }).fill(value)
  await page.getByRole('button', { name: 'Review details', exact: true }).click()
  await page.getByRole('button', { name: 'Register Organisation', exact: true }).click()
}

test('registration displays the public organisation and tenant labels while onboarding uses the internal UUID', async ({ page }) => {
  await mockCheckout(page, { signedOut: true, organisationId: internalOrganisationId })
  const paths = organisationRequests(page)
  await page.route('**/api/auth/organisation/signup', route => route.fulfill({ status: 202, json: {
    challengeId: '019b36b0-42ad-7a12-9f23-4c05c913a11b', nextStep: 'VERIFY_EMAIL',
    expiresAt: new Date(Date.now() + 600000).toISOString(),
  } }))
  await page.route('**/api/auth/organisation/email-verification/verify', route => route.fulfill({ json: {
    account: { email: 'owner@example.test', publicId: accountPublicId },
    nextStep: 'REGISTER_ORGANISATION', accountStatus: 'ACTIVE', emailVerified: true, csrfToken: 'test-csrf',
  } }))
  await page.route('**/api/organisations', route => route.fulfill({ status: 201, json: {
    organisationId: internalOrganisationId, publicId: organisationPublicId, tenantId,
    membership: { publicId: membershipPublicId, role: 'OWNER', status: 'ACTIVE' },
    onboarding: { nextStep: 'CHOOSE_PLAN', completedAt: null },
  } }))

  await page.goto('/create-account')
  await fillAccount(page)
  await page.getByLabel('Verification code', { exact: true }).fill('123456')
  await expect(page).toHaveURL(/\/register-organisation$/)
  await fillOrganisation(page)

  await expect(page.getByRole('heading', { name: 'Organisation registered' })).toBeVisible()
  await expect(page.getByText('Organisation ID', { exact: true }).locator('..')).toContainText(organisationPublicId)
  await expect(page.getByText('Tenant ID', { exact: true }).locator('..')).toContainText(tenantId)
  await expect(page.getByText(internalOrganisationId, { exact: true })).toHaveCount(0)
  await expect.poll(() => paths.includes(`/api/organisations/${internalOrganisationId}/onboarding`)).toBe(true)
  await page.getByRole('link', { name: 'Continue to plans' }).click()
  await expect(page.getByRole('heading', { name: 'Choose a plan', exact: true })).toBeVisible()
  expect(paths.length).toBeGreaterThan(0)
  expect(paths.every(path => path.startsWith(`/api/organisations/${internalOrganisationId}/`))).toBe(true)
})

test('session restore shows account, membership, organisation and tenant labels without changing workspace routes', async ({ page }) => {
  await mockCheckout(page, {
    organisationId: internalOrganisationId, accountPublicId, membershipPublicId, organisationPublicId, tenantId,
    step: 'COMPLETE', subscription: activeSubscription,
  })
  const paths = organisationRequests(page)

  await page.goto(`${dashboardPath}/organisation`)
  await expect(page.getByRole('heading', { name: 'Organisation', exact: true })).toBeVisible()
  await expect(page.getByText('Organisation ID', { exact: true }).locator('..')).toContainText(organisationPublicId)
  await expect(page.getByText('Tenant ID', { exact: true }).locator('..')).toContainText(tenantId)
  await expect(page.getByText(internalOrganisationId, { exact: true })).toHaveCount(0)
  await page.reload()
  await expect(page.getByText('Organisation ID', { exact: true }).locator('..')).toContainText(organisationPublicId)

  await page.goto(`${dashboardPath}/account`)
  await page.getByRole('link', { name: /Account information/ }).click()
  await expect(page.getByText('Account ID', { exact: true }).locator('..')).toContainText(accountPublicId)
  await page.getByRole('link', { name: 'Back to Account' }).click()
  await page.getByRole('button', { name: 'View organisation membership details' }).click()
  await page.locator('#organisation-membership-detail').getByRole('link').first().click()
  await expect(page.getByText('Membership ID', { exact: true }).locator('..')).toContainText(membershipPublicId)
  await expect(page).toHaveURL(`${dashboardPath}/account/memberships/${internalOrganisationId}`)
  expect(paths).toContain(`/api/organisations/${internalOrganisationId}/workspace`)
  expect(paths.every(path => path.startsWith(`/api/organisations/${internalOrganisationId}/`))).toBe(true)
})
