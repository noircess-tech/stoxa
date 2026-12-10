import { expect, test } from '@playwright/test'
import { subscription, workspaceEndpoint, workspacePath, workspaceSession } from './fixtures.js'

test.use({ viewport: { width: 820, height: 900 } })

test('black workspace presents the persistent header and four mobile dock links without overflow', async ({ page }) => {
  await workspaceSession(page)
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto(workspacePath)
  const dock = page.getByRole('navigation', { name: 'Workspace navigation' })
  await expect(page.getByRole('banner')).toBeVisible()
  await expect(page.locator('.workspace-shell')).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await expect(dock.getByRole('link')).toHaveCount(4)
  for (const [index, name] of ['Home', 'Space', 'Work', 'Account'].entries()) {
    await expect(dock.getByRole('link').nth(index)).toHaveAccessibleName(name)
  }
  await expect(dock.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await expect(page.locator('aside')).toHaveCount(0)
  await page.getByRole('button', { name: 'Open Notifications' }).click()
  await expect(page.getByRole('dialog', { name: 'Notifications' })).toContainText('Notifications unavailable')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Open Account' }).click()
  await expect(page.getByRole('dialog', { name: 'Account' })).toContainText('owner@example.test')
  await page.getByRole('link', { name: 'Account details' }).click()
  await expect(page.getByRole('heading', { name: 'Account', exact: true })).toBeVisible()
  await page.getByRole('link', { name: /Security Password and active sessions/ }).click()
  await expect(page.getByRole('link', { name: 'Active sessions' })).toBeVisible()
  await expect(dock).toBeVisible()
})

test('opt-in branding falls back to the STOXA logo when the custom image cannot load', async ({ page }) => {
  await workspaceSession(page)
  await page.route('https://example.test/brand.svg', route => route.abort())
  await page.route('**' + workspaceEndpoint, route => route.fulfill({ json: {
    organisation: { id: 'test-organisation', name: 'Test organisation' }, subscription,
    branding: { enabled: true, displayName: 'Custom brand', logoUrl: 'https://example.test/brand.svg' },
  } }))
  await page.goto(workspacePath, { waitUntil: 'domcontentloaded' })
  const brand = page.getByRole('link', { name: 'Custom brand workspace home for Test organisation' })
  await expect(brand).toBeVisible()
  await expect(brand.getByRole('img')).toHaveAttribute('src', /\/logo\.svg$/)
})

test('Account opens live sessions and requires confirmation before signing out', async ({ page }) => {
  const api = await workspaceSession(page)
  await page.route('**/api/auth/organisation/sessions', route => route.fulfill({ json: {
    sessions: [{ id: 'current-session', current: true, deviceName: 'This browser' }],
  } }))
  await page.route('**/api/auth/organisation/logout', async route => {
    expect(route.request().headers()['x-csrf-token']).toBe('test-csrf')
    api.signedOut = true
    await route.fulfill({ status: 204 })
  })
  await page.goto(workspacePath)
  await page.getByRole('navigation', { name: 'Workspace navigation' }).getByRole('link', { name: 'Account', exact: true }).click()
  await page.getByRole('link', { name: /Security Password and active sessions/ }).click()
  await expect(page).toHaveURL(workspacePath + '/account/security')
  await expect(page.getByRole('heading', { name: 'Security', exact: true })).toBeVisible()
  const sessionsLink = page.getByRole('link', { name: 'Active sessions', exact: true })
  await expect(sessionsLink).toHaveAttribute('href', workspacePath + '/account/security/sessions')
  await sessionsLink.click()
  await expect(page).toHaveURL(workspacePath + '/account/security/sessions')
  await expect(page.getByRole('heading', { name: 'Active sessions', exact: true })).toBeVisible()
  await expect(page.getByText('Current session', { exact: true })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Workspace navigation' })).toBeVisible()
  await page.getByRole('navigation', { name: 'Workspace navigation' }).getByRole('link', { name: 'Account', exact: true }).click()
  await page.locator('main').getByRole('button', { name: 'Sign out', exact: true }).click()
  const confirmation = page.getByRole('dialog', { name: 'Sign out of STOXA?' })
  await expect(confirmation).toBeVisible()
  await confirmation.getByRole('button', { name: 'Cancel' }).click()
  expect(api.signedOut).toBe(false)
  await page.locator('main').getByRole('button', { name: 'Sign out', exact: true }).click()
  await confirmation.getByRole('button', { name: 'Sign out', exact: true }).click()
  await expect(page).toHaveURL('/auth/login')
  expect(api.signedOut).toBe(true)
})
