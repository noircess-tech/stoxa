import { expect, test } from '@playwright/test'
import { subscription, workspacePath, workspaceSession } from '../src/modules/workspace/tests/fixtures.js'

test('an activated organisation resumes at its selected landing page', async ({ page }) => {
  await workspaceSession(page, { step: 'COMPLETE', subscription })
  await page.addInitScript(() => {
    globalThis.localStorage.setItem('stoxa:workspace:' + JSON.stringify(['test-organisation', 'owner@example.test']),
      JSON.stringify({ defaultLanding: 'space' }))
  })
  await page.goto('/auth/login')
  await expect(page).toHaveURL(workspacePath + '/space')
  await expect(page.getByRole('heading', { name: 'Space', exact: true })).toBeVisible({ timeout: 30000 })
})

test('an administrator lands on Space after signing in when selected', async ({ page }) => {
  const session = {
    admin: { adminId: 'ADM-000001', email: 'admin@example.test', username: 'stoxa.admin',
      firstName: 'Amani', lastName: 'Mwangi', role: 'PLATFORM_ADMIN', permissions: [] },
    csrfToken: 'admin-csrf', sessionExpiresAt: '2027-01-01T00:00:00.000Z',
  }
  await page.route('**/api/auth/platform/session', route => route.fulfill({ status: 401, json: { code: 'UNAUTHENTICATED' } }))
  await page.route('**/api/auth/platform/login', route => route.fulfill({ json: session }))
  await page.addInitScript(() => {
    globalThis.localStorage.setItem('stoxa:admin:appearance:ADM-000001', JSON.stringify({ defaultLanding: 'space' }))
  })
  await page.goto('/admin/login')
  await page.getByLabel('Username or email').fill('stoxa.admin')
  await page.getByLabel('Password', { exact: true }).fill('StoxaAdmin1!')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL('/admin/space')
  await expect(page.getByRole('heading', { name: 'Space', exact: true })).toBeVisible()
})
