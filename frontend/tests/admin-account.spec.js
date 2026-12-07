import { expect, test } from '@playwright/test'
import { Buffer } from 'node:buffer'

const initialAccount = {
  adminId: 'ADM-000042', email: 'amani@example.test', username: 'amani.admin',
  firstName: 'Amani', lastName: 'Mwangi', phoneNumber: '+254700000042',
  jobTitle: 'Platform operations', status: 'ACTIVE', profilePhotoUrl: null,
}

function session(account = initialAccount) {
  return {
    admin: { ...account, role: 'PLATFORM_ADMIN', permissions: ['PM-03'] },
    csrfToken: 'admin-csrf', sessionExpiresAt: '2027-01-01T00:00:00.000Z',
  }
}

async function stubAccount(page) {
  let account = { ...initialAccount }
  await page.route('**/api/auth/platform/session', route => route.fulfill({ json: session(account) }))
  await page.route('**/api/platform/account', route => route.fulfill({ json: { account } }))
  return { get: () => account, set: next => { account = next } }
}

test('account shows live administrator data and accessible in-place tabs', async ({ page }) => {
  await stubAccount(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/admin/account')

  await expect(page.getByRole('heading', { name: 'Account', exact: true })).toBeVisible()
  await expect(page.getByText('Manage your personal information, security and preferences.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Administrator profile summary' })).toContainText('Amani Mwangi')
  await expect(page.getByRole('region', { name: 'Administrator profile summary' })).toContainText('@amani.admin')
  await expect(page.getByRole('region', { name: 'Administrator profile summary' })).toContainText('Platform Admin')
  await expect(page.getByText('ADM-000042')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Admin navigation' }).getByRole('link')).toHaveCount(3)

  const profileTab = page.getByRole('tab', { name: 'Profile' })
  await expect(profileTab).toHaveAttribute('aria-selected', 'true')
  await profileTab.focus()
  await profileTab.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Security' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('heading', { name: 'Authentication' })).toBeVisible()
  await page.getByRole('tab', { name: 'Security' }).press('End')
  await expect(page.getByRole('tab', { name: 'Preferences' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText('Appearance', { exact: true })).toBeVisible()
  expect(await page.locator('html').evaluate(element => element.scrollWidth)).toBe(390)
})

test('username conflict is shown and a successful profile update sends the full API payload', async ({ page }) => {
  const account = await stubAccount(page)
  let attempts = 0
  await page.route('**/api/platform/account/profile', async route => {
    attempts += 1
    expect(route.request().headers()['x-csrf-token']).toBe('admin-csrf')
    expect(route.request().postDataJSON()).toEqual({
      firstName: 'Amani', lastName: 'Mwangi', username: 'new.admin',
      phoneNumber: '+254700000042', jobTitle: 'Platform operations',
    })
    if (attempts === 1) {
      await route.fulfill({ status: 409, json: { code: 'USERNAME_ALREADY_REGISTERED', message: 'Username already exists.' } })
      return
    }
    const next = { ...account.get(), username: 'new.admin' }
    account.set(next)
    await route.fulfill({ json: { account: next } })
  })
  await page.goto('/admin/account')
  await page.getByRole('button', { name: /Username @amani\.admin/ }).click()
  await expect(page.getByRole('heading', { name: 'Change username' })).toBeVisible()
  await page.getByLabel('Username', { exact: true }).fill('new.admin')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('alert')).toContainText('That username is already in use')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('region', { name: 'Administrator profile summary' })).toContainText('@new.admin')
  expect(attempts).toBe(2)
})

test('a cropped profile picture uploads through the authenticated account endpoint', async ({ page }) => {
  const account = await stubAccount(page)
  const tinyPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL8NwAAAABJRU5ErkJggg==', 'base64')
  let uploaded = false
  await page.route(/\/api\/platform\/account\/profile-photo(?:\?.*)?$/, async route => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ contentType: 'image/png', body: tinyPng })
      return
    }
    expect(route.request().headers()['x-csrf-token']).toBe('admin-csrf')
    expect(route.request().headers()['content-type']).toContain('multipart/form-data')
    uploaded = true
    const next = { ...account.get(), profilePhotoUrl: '/api/platform/account/profile-photo' }
    account.set(next)
    await route.fulfill({ json: { account: next } })
  })
  await page.goto('/admin/account')
  await page.getByRole('button', { name: /Profile picture Add a picture/ }).click()
  await page.getByLabel('Choose a profile picture').setInputFiles({ name: 'portrait.png', mimeType: 'image/png', buffer: tinyPng })
  await expect(page.getByRole('img', { name: 'Cropped profile picture preview' })).toBeVisible()
  await page.getByRole('button', { name: 'Save picture' }).click()
  const image = page.getByRole('region', { name: 'Administrator profile summary' }).getByRole('img')
  await expect(image).toBeVisible()
  await expect.poll(() => image.evaluate(element => element.naturalWidth)).toBeGreaterThan(0)
  expect(uploaded).toBe(true)
})

test('password change verifies the current password and returns to sign-in', async ({ page }) => {
  await stubAccount(page)
  let changed = false
  await page.route('**/api/platform/account/password', async route => {
    expect(route.request().headers()['x-csrf-token']).toBe('admin-csrf')
    expect(route.request().postDataJSON()).toEqual({ currentPassword: 'OldPassword1!', password: 'NewPassword1!' })
    changed = true
    await route.fulfill({ status: 204, body: '' })
  })
  await page.route('**/api/auth/platform/logout', route => route.fulfill({ status: 401, json: { code: 'UNAUTHENTICATED' } }))
  await page.goto('/admin/account')
  await page.getByRole('tab', { name: 'Security' }).click()
  await page.getByRole('button', { name: /Change your account password/ }).click()
  await page.locator('input[name="currentPassword"]').fill('OldPassword1!')
  await page.locator('input[name="password"]').fill('NewPassword1!')
  await page.locator('input[name="confirmPassword"]').fill('NewPassword1!')
  await page.getByRole('button', { name: 'Show new password' }).click()
  await expect(page.locator('input[name="password"]')).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Update password' }).click()
  await expect(page).toHaveURL('/admin/login')
  expect(changed).toBe(true)
})

test('account sign out requires confirmation and ends the platform session', async ({ page }) => {
  await stubAccount(page)
  let logouts = 0
  await page.route('**/api/auth/platform/logout', async route => {
    logouts += 1
    expect(route.request().headers()['x-csrf-token']).toBe('admin-csrf')
    await route.fulfill({ status: 204, body: '' })
  })
  await page.goto('/admin/account')
  await page.locator('main').getByRole('button', { name: 'Sign out', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Sign out of STOXA?' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
  expect(logouts).toBe(0)
  await page.locator('main').getByRole('button', { name: 'Sign out', exact: true }).click()
  await dialog.getByRole('button', { name: 'Sign out', exact: true }).click()
  await expect(page).toHaveURL('/admin/login')
  expect(logouts).toBe(1)
})

test('appearance changes immediately while unsupported account-wide sync is disclosed', async ({ page }) => {
  await stubAccount(page)
  await page.goto('/admin/account')
  await page.getByRole('tab', { name: 'Preferences' }).click()
  await page.getByRole('button', { name: /Light Bright and clear/ }).click()
  await expect(page.locator('.workspace-shell').first()).toHaveAttribute('data-theme', 'light')
  await expect(page.getByRole('button', { name: /Light Bright and clear/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText(/not synced to your administrator account/)).toBeVisible()
  await page.reload()
  await page.getByRole('tab', { name: 'Preferences' }).click()
  await expect(page.locator('.workspace-shell').first()).toHaveAttribute('data-theme', 'light')
})
