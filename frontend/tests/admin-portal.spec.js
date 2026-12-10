import { expect, test } from '@playwright/test'

const session = role => ({
  admin: {
    adminId: 'ADM-000001', email: 'admin@example.test', username: 'stoxa.admin',
    firstName: 'Amani', lastName: 'Mwangi', role, permissions: [],
  },
  csrfToken: 'admin-csrf', sessionExpiresAt: '2027-01-01T00:00:00.000Z',
})

async function stubSession(page, role) {
  await page.route('**/api/auth/platform/session', route =>
    route.fulfill(role ? { json: session(role) } : { status: 401, json: { code: 'UNAUTHENTICATED' } }))
}

test('admin pages require a separate administrator session', async ({ page }) => {
  await stubSession(page)
  await page.goto('/admin/account')
  await expect(page).toHaveURL('/admin/login', { timeout: 30000 })
  await expect(page.getByRole('heading', { name: 'Sign in to the Admin Portal' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Admin navigation' })).toHaveCount(0)
})

test('username sign in opens a role-filtered three-item admin workspace', async ({ page }) => {
  await stubSession(page)
  await page.route('**/api/auth/platform/login', async route => {
    expect(route.request().postDataJSON()).toEqual({ identifier: 'stoxa.admin', password: 'StoxaAdmin1!' })
    await route.fulfill({ json: session('FINANCE_ADMIN') })
  })
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/admin/login')
  await page.getByLabel('Username or email').fill('stoxa.admin')
  await page.getByLabel('Password', { exact: true }).fill('StoxaAdmin1!')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL('/admin')
  const dock = page.getByRole('navigation', { name: 'Admin navigation' })
  await expect(dock.getByRole('link')).toHaveCount(3)
  await expect(dock.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('heading', { name: 'Subscription', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Tenant', exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Manage administrators/i })).toHaveCount(0)
  expect(await page.locator('html').evaluate(element => element.scrollWidth)).toBe(320)
})

test('only a Super Admin sees the administrator directory', async ({ page }) => {
  await stubSession(page, 'SUPER_ADMIN')
  await page.route('**/api/platform/account', route => route.fulfill({ json: { account: {
    adminId: 'ADM-000001', email: 'admin@example.test', username: 'stoxa.admin',
    firstName: 'Amani', lastName: 'Mwangi', phoneNumber: '+254700000000',
  } } }))
  await page.route('**/api/platform/administrators', route => route.fulfill({ json: {
    administrators: [{ adminId: 'ADM-000001', email: 'admin@example.test', username: 'stoxa.admin',
      firstName: 'Amani', lastName: 'Mwangi', role: 'SUPER_ADMIN', status: 'ACTIVE' }],
  } }))
  await page.goto('/admin/account')
  await expect(page.getByRole('heading', { name: 'Account', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'View administrator access details' }).click()
  await expect(page.getByText('ADM-000001', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Back to Account' }).click()
  await page.getByRole('link', { name: 'Manage administrators' }).click()
  await expect(page).toHaveURL('/admin/account/administrators')
  await expect(page.getByRole('link', { name: /Invite administrator/i })).toBeVisible()
  await expect(page.getByText('admin@example.test').first()).toBeVisible()
})

test('an invitation requires OTP verification before username and password setup', async ({ page }) => {
  await stubSession(page)
  const invitation = { adminId: 'ADM-000002', email: 'invitee@example.test', role: 'SUPPORT_ADMIN',
    expiresAt: '2027-01-01T00:00:00.000Z' }
  await page.route('**/api/auth/platform/invitations/validate?token=invite-token', route =>
    route.fulfill({ json: { invitation } }))
  await page.route('**/api/auth/platform/invitations/verify', async route => {
    expect(route.request().postDataJSON()).toEqual({ token: 'invite-token', code: '123456' })
    await route.fulfill({ json: { invitation, setupToken: 'setup-token', expiresAt: '2027-01-01T00:00:00.000Z' } })
  })
  await page.route('**/api/auth/platform/invitations/complete', async route => {
    const body = route.request().postDataJSON()
    expect(body.setupToken).toBe('setup-token')
    expect(body.username).toBe('invited.admin')
    expect(body.password).toBe('StoxaAdmin1!')
    await route.fulfill({ json: { status: 'ACTIVE' } })
  })
  await page.goto('/admin/activate?token=invite-token')
  await expect(page.getByText('invitee@example.test')).toBeVisible()
  await page.getByLabel('Verification code').fill('123456')
  await page.getByRole('button', { name: 'Verify invitation' }).click()
  await expect(page).toHaveURL('/admin/setup')
  await page.getByLabel('First name').fill('Nia')
  await page.getByLabel('Last name').fill('Lagat')
  await page.getByLabel('Username').fill('invited.admin')
  await page.getByLabel('Phone number').fill('+254700000001')
  await page.getByLabel('Job title').fill('Support administrator')
  await page.getByLabel('Create password').fill('StoxaAdmin1!')
  await page.getByLabel('Confirm password').fill('StoxaAdmin1!')
  await page.getByRole('button', { name: 'Create administrator account' }).click()
  await expect(page).toHaveURL('/admin/login')
  await expect(page.getByText('Your administrator account is active.')).toBeVisible()
})
