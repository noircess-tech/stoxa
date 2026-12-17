import { expect, test } from '@playwright/test'
import { subscription, workspaceEndpoint, workspacePath, workspaceSession } from './fixtures.js'

test('signed-out workspace deep links go to sign in', async ({ page }) => {
  await workspaceSession(page, { signedOut: true })
  await page.goto(workspacePath + '/insight')
  await expect(page).toHaveURL(/\/auth\/login$/)
  await expect(page.getByRole('navigation', { name: 'Workspace navigation' })).toHaveCount(0)
})

test('incomplete onboarding resumes without reading workspace data', async ({ page }) => {
  await workspaceSession(page, { step: 'CHOOSE_PLAN' })
  let workspaceReads = 0
  page.on('request', request => {
    if (request.url().endsWith(workspaceEndpoint)) workspaceReads += 1
  })
  await page.goto(workspacePath + '/settings')
  await expect(page).toHaveURL(/\/choose-plan$/)
  expect(workspaceReads).toBe(0)
})

test('an unauthorised workspace exposes no organisation data or navigation', async ({ page }) => {
  await workspaceSession(page)
  await page.route('**' + workspaceEndpoint, route => route.fulfill({ status: 403, json: { code: 'FORBIDDEN' } }))
  await page.goto(workspacePath + '/organisation')
  await expect(page.getByRole('heading', { name: 'Workspace access denied' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Workspace navigation' })).toHaveCount(0)
})

test('a temporary workspace failure can recover without leaving the page', async ({ page }) => {
  await workspaceSession(page)
  await page.route('**' + workspaceEndpoint, route => route.fulfill({ status: 503, json: {} }), { times: 1 })
  await page.goto(workspacePath)
  await expect(page.getByRole('heading', { name: /Workspace details unavailable/ })).toBeVisible()
  await page.getByRole('button', { name: 'Check again' }).click()
  await expect(page.getByRole('heading', { name: 'Applications', exact: true })).toBeVisible()
})

test('the workspace refreshes scoped app access and hides work from other apps', async ({ page }) => {
  await workspaceSession(page)
  const access = { revision: 'initial', applicationIds: ['inventory'], branchName: 'Central', departmentName: 'Stock team', roleName: 'Stock coordinator',
    resources: { work: true } }
  await page.route('**' + workspaceEndpoint, route => route.fulfill({ json: {
    organisation: { id: 'test-organisation', name: 'Test organisation' }, subscription, access,
  } }))
  await page.route('**' + workspaceEndpoint + '/work', route => route.fulfill({ json: { items: [
    { id: 'count-1', title: 'Count items on shelf A', applicationId: 'inventory' },
    { id: 'sale-1', title: 'Review a sales order', applicationId: 'sales' },
  ] } }))
  await page.goto(workspacePath)
  await expect(page.getByRole('link', { name: 'Open Inventory', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open Sales', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Pin Inventory' }).click()
  const dock = page.getByRole('navigation', { name: 'Workspace navigation' })
  await dock.getByRole('link', { name: 'Work' }).click()
  await expect(page.getByRole('heading', { name: 'Count items on shelf A' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Review a sales order' })).toHaveCount(0)
  access.applicationIds = []
  access.revision = 'revoked'
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.getByRole('heading', { name: 'Count items on shelf A' })).toHaveCount(0)
  await dock.getByRole('link', { name: 'Home' }).click()
  await expect(page.getByRole('link', { name: 'Open Inventory', exact: true })).toHaveCount(0)
  await page.goto(workspacePath + '/apps/inventory')
  await expect(page.getByRole('heading', { name: 'Application unavailable' })).toBeVisible()
})

test('system app routes enforce the workspace application scope', async ({ page }) => {
  await workspaceSession(page)
  await page.route('**' + workspaceEndpoint, route => route.fulfill({ json: {
    organisation: { id: 'test-organisation', name: 'Test organisation' }, subscription,
    access: { applicationIds: ['inventory'] },
  } }))

  await page.goto(workspacePath + '/access')
  await expect(page.getByRole('heading', { name: 'Application unavailable' })).toBeVisible()

  await page.goto(workspacePath + '/security/mfa/policy')
  await expect(page.getByRole('heading', { name: 'Application unavailable' })).toBeVisible()
})
