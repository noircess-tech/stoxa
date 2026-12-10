import { expect, test } from '@playwright/test'
import { Buffer } from 'node:buffer'

test.use({ viewport: { width: 820, height: 900 } })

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

test('account shows live administrator identity, contact details and dedicated preferences', async ({ page }) => {
  await stubAccount(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/admin/account')

  await expect(page.getByRole('heading', { name: 'Account', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Amani Mwangi' })).toBeVisible()
  await expect(page.getByText('@amani.admin', { exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Administration identity' })).toContainText('Platform Admin')
  await expect(page.getByText('amani@example.test', { exact: true })).toBeVisible()
  await expect(page.getByText('+254700000042', { exact: true })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Admin navigation' }).getByRole('link')).toHaveCount(3)

  await page.getByRole('link', { name: /Security Password and current session/ }).click()
  await expect(page.getByRole('heading', { name: 'Authentication' })).toBeVisible()
  await page.getByRole('button', { name: 'Back to Account' }).click()
  await page.getByRole('link', { name: 'Preferences' }).click()
  await expect(page).toHaveURL('/admin/account/preferences')
  await expect(page.getByText('Personalise your STOXA experience.')).toBeVisible()
  expect(await page.locator('html').evaluate(element => element.scrollWidth)).toBe(390)
})

test('desktop username conflict is shown and a successful profile update sends the full API payload', async ({ page }) => {
  await page.setViewportSize({ width: 1160, height: 900 })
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
  await page.getByRole('button', { name: 'Edit profile' }).click()
  await page.getByRole('button', { name: /Username @amani.admin/ }).click()
  const editor = page.locator('#admin-profile-editor')
  await expect(page).toHaveURL('/admin/account/profile/username')
  await editor.getByLabel('Username', { exact: true }).fill('new.admin')
  await editor.getByRole('button', { name: 'Save changes' }).click()
  await expect(editor.getByRole('alert')).toContainText('That username is already in use')
  await editor.getByRole('button', { name: 'Save changes' }).click()
  await expect(page).toHaveURL('/admin/account/profile')
  await expect(page.getByRole('button', { name: /Username @new.admin/ })).toBeVisible()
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
  await page.getByRole('button', { name: 'Edit profile' }).click()
  await page.getByRole('button', { name: /Profile picture Add a picture/ }).click()
  await page.getByLabel('Choose a profile picture').setInputFiles({ name: 'invalid.txt', mimeType: 'text/plain', buffer: Buffer.from('not an image') })
  await expect(page.getByRole('alert')).toContainText('supported file type')
  expect(uploaded).toBe(false)
  await page.getByLabel('Choose a profile picture').setInputFiles({ name: 'portrait.png', mimeType: 'image/png', buffer: tinyPng })
  await expect(page.getByRole('img', { name: 'Cropped profile picture preview' })).toBeVisible()
  await page.getByRole('button', { name: 'Save picture' }).click()
  await expect(page).toHaveURL('/admin/account/profile')
  await expect(page.getByRole('button', { name: /Profile picture Picture added/ })).toBeVisible()
  await page.getByRole('button', { name: 'Back to Account' }).click()
  await expect(page).toHaveURL('/admin/account')
  const image = page.getByRole('region', { name: 'Profile', exact: true }).getByRole('img')
  await expect(image).toBeVisible()
  await expect.poll(() => image.evaluate(element => element.naturalWidth)).toBeGreaterThan(0)
  expect(uploaded).toBe(true)
})

test('desktop password change verifies the current password and returns to sign-in', async ({ page }) => {
  await page.setViewportSize({ width: 1160, height: 900 })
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
  await page.getByRole('link', { name: /Security Password and current session/ }).click()
  await expect(page.getByText('Current session', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /Password Change your account password/ }).click()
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

test('preferences change the workspace theme and survive reload on the same device', async ({ page }) => {
  await stubAccount(page)
  await page.goto('/admin/account')
  await page.getByRole('link', { name: 'Preferences' }).click()
  await page.getByRole('button', { name: 'Light', exact: true }).click()
  await expect(page.locator('.workspace-shell').first()).toHaveAttribute('data-theme', 'light')
  await expect(page.getByRole('button', { name: 'Light', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Changes are saved on this device.')).toBeVisible()
  await page.reload()
  await expect(page.locator('.workspace-shell').first()).toHaveAttribute('data-theme', 'light')
})
