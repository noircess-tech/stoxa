import { expect, test } from '@playwright/test'
import { URL } from 'node:url'

function recordApiRequests(page) {
  const calls = []
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/api/')) calls.push(request.url())
  })
  return calls
}

test('preview menu opens the public website and activated sample workspace', async ({ page }) => {
  const calls = recordApiRequests(page)
  await page.goto('/preview')
  await expect(page.getByRole('heading', { name: 'STOXA web preview' })).toBeVisible()
  await page.getByRole('link', { name: 'Open public website' }).click()
  await expect(page).toHaveURL(/\/preview\/site\/?$/)
  await page.goto('/preview/site/contact')
  await page.getByLabel('Full name').fill('Amani Mwangi')
  await page.getByLabel('Email address').fill('amani@example.com')
  await page.getByLabel('Subject').fill('Preview enquiry')
  await page.getByLabel('Message', { exact: true }).fill('This message stays in the sample preview.')
  await page.getByRole('button', { name: 'Submit', exact: true }).click()
  await expect(page.getByText('Thank you. STOXA received your message.')).toBeVisible()
  await page.getByRole('link', { name: 'Preview menu' }).click()
  await page.getByRole('link', { name: 'View Demo', exact: true }).click()
  await expect(page).toHaveURL(/\/demo$/)
  await expect(page.getByRole('heading', { name: 'Applications', exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Applications', exact: true }).getByRole('link', { name: 'Open Inventory', exact: true })).toBeVisible()
  await page.goto('/preview/onboarding/organisations/preview-workspace/dashboard/apps')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Apps', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Unavailable', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Finance', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open Finance introduction' })).toHaveCount(0)
  expect(calls).toHaveLength(0)
})

test('sample sign-in opens the workspace through the real login form', async ({ page }) => {
  const calls = recordApiRequests(page)
  await page.goto('/preview/site/auth/login')
  await expect(page.getByLabel('Username')).toHaveValue('amani.mwangi')
  await expect(page.getByLabel('Username')).toHaveAttribute('type', 'text')
  await page.getByLabel('Username').fill('not a username')
  await expect(page.locator('.field-error').filter({ hasText: 'Enter your username or registered email.' })).toBeVisible()
  await page.getByLabel('Username').fill('AMANI.MWANGI')
  await page.getByLabel('Password', { exact: true }).fill('StoxaPreview1!')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page).toHaveURL('/preview/site/organisations/preview-workspace/dashboard')
  await expect(page.getByRole('region', { name: 'Applications', exact: true }).getByRole('link', { name: 'Open Inventory', exact: true })).toBeVisible()
  expect(calls).toHaveLength(0)
})

test('registered email remains a sign-in fallback', async ({ page }) => {
  const calls = recordApiRequests(page)
  await page.goto('/preview/site/auth/login')
  await page.getByLabel('Username').fill('AMANI@EXAMPLE.COM')
  await page.getByLabel('Password', { exact: true }).fill('StoxaPreview1!')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page).toHaveURL('/preview/site/organisations/preview-workspace/dashboard')
  expect(calls).toHaveLength(0)
})

test('sample onboarding starts with prefilled details and shows the verification code', async ({ page }) => {
  const calls = recordApiRequests(page)
  await page.goto('/preview')
  await page.getByRole('link', { name: 'Start sample onboarding' }).click()
  await expect(page).toHaveURL('/preview/onboarding/create-account')
  await expect(page.getByLabel('First name')).toHaveValue('Amani')
  await expect(page.getByLabel('Username')).toHaveValue('amani.mwangi')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Create Account', exact: true }).click()
  await expect(page).toHaveURL('/preview/onboarding/verify-email')
  await expect(page.getByText('482931', { exact: true })).toBeVisible()
  expect(calls).toHaveLength(0)
})
