import { expect, test } from '@playwright/test'
import { subscription, workspaceEndpoint, workspacePath, workspaceSession } from './fixtures.js'

test('white workspace presents the persistent header and a mobile dock without overflow', async ({ page }) => {
  await workspaceSession(page)
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto(workspacePath)
  const dock = page.getByRole('navigation', { name: 'Workspace navigation' })
  await expect(page.getByRole('banner')).toBeVisible()
  await expect(page.locator('.workspace-shell')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(dock.getByRole('link')).toHaveCount(6)
  await expect(dock.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await expect(page.locator('aside')).toHaveCount(0)
  await page.getByRole('button', { name: 'Open Continuity' }).click()
  await expect(page.getByRole('dialog', { name: 'Continuity' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'View active sessions' })).toHaveAttribute('href', workspacePath + '/account/sessions')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Open Continuity' })).toBeFocused()
  await page.getByRole('button', { name: 'Open Notifications' }).click()
  await expect(page.getByRole('dialog', { name: 'Notifications' })).toContainText('coming soon')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Open Account' }).click()
  await expect(page.getByRole('dialog', { name: 'Account' })).toContainText('owner@example.test')
  await page.getByRole('link', { name: 'Account details' }).click()
  await expect(page.getByRole('heading', { name: 'Account', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Manage active sessions' })).toBeVisible()
  await expect(dock).toBeVisible()
})

test('opt-in branding falls back to the STOXA logo when the custom image cannot load', async ({ page }) => {
  await workspaceSession(page)
  await page.route('**' + workspaceEndpoint, route => route.fulfill({ json: {
    organisation: { id: 'test-organisation', name: 'Test organisation' }, subscription,
    branding: { enabled: true, displayName: 'Custom brand', logoUrl: 'https://example.test/brand.svg' },
  } }))
  await page.goto(workspacePath)
  const brand = page.getByRole('link', { name: 'Custom brand workspace home for Test organisation' })
  await expect(brand).toBeVisible()
  await expect(brand.getByRole('img')).toHaveAttribute('src', /\/logo\.svg$/)
})

test('Continuity opens live session management and Account uses the existing sign-out API', async ({ page }) => {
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
  await page.getByRole('button', { name: 'Open Continuity' }).click()
  await page.getByRole('link', { name: 'View active sessions' }).click()
  await expect(page.getByRole('heading', { name: 'Active sessions', exact: true })).toBeVisible()
  await expect(page.getByText('Current session', { exact: true })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Workspace navigation' })).toBeVisible()
  await page.getByRole('button', { name: 'Open Account' }).click()
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await expect(page).toHaveURL('/auth/login')
})
