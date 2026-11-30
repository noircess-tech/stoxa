import { expect, test } from '@playwright/test'
import { workspacePath, workspaceSession } from './fixtures.js'

test('dock navigation and refresh preserve the organisation and focused page', async ({ page }) => {
  await workspaceSession(page)
  await page.goto(workspacePath)
  const dock = page.getByRole('navigation', { name: 'Workspace navigation' })
  for (const name of ['Apps', 'My Work', 'Flow', 'Insight', 'Spaces']) {
    await dock.getByRole('link', { name, exact: true }).click()
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
    await expect(dock.getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page')
  }
  await expect(page.getByRole('main')).toBeFocused()
  await page.reload()
  await expect(page).toHaveURL(workspacePath + '/spaces')
  await expect(page.getByRole('heading', { name: 'Spaces', exact: true })).toBeVisible()
})

test('command works by keyboard and excludes locked applications', async ({ page }) => {
  await workspaceSession(page)
  await page.goto(workspacePath)
  await expect(page.getByRole('navigation', { name: 'Workspace navigation' })).toBeVisible()
  await page.keyboard.press('Control+k')
  const search = page.getByRole('combobox', { name: 'Search workspace' })
  await expect(search).toBeFocused()
  await search.fill('finance')
  await expect(page.getByText('No matching pages or applications.')).toBeVisible()
  await search.fill('flow')
  await expect(page.getByRole('option', { name: /Flow/ })).toBeVisible()
  await search.press('ArrowDown')
  await search.press('Enter')
  await expect(page).toHaveURL(workspacePath + '/flow')
  await expect(page.getByRole('heading', { name: 'Flow', exact: true })).toBeVisible()
})

test('live Apps only lists entitled business modules and blocks outside-plan deep links', async ({ page }) => {
  await workspaceSession(page)
  await page.goto(workspacePath + '/apps')
  const catalogue = page.getByRole('region', { name: 'Application catalogue' })
  await expect(catalogue.getByRole('article')).toHaveCount(7)
  for (const module of ['Point of Sale', 'Inventory', 'Sales']) {
    await expect(catalogue.getByRole('link', { name: 'Open ' + module + ' introduction' })).toBeVisible()
  }
  await expect(catalogue.getByRole('heading', { name: 'Finance', exact: true })).toHaveCount(0)
  await expect(catalogue.getByRole('button', { name: 'Unavailable', exact: true })).toHaveCount(0)
  await catalogue.getByRole('searchbox', { name: 'Search applications' }).fill('Finance')
  await expect(catalogue.getByText('No matching applications')).toBeVisible()
  await page.goto(workspacePath + '/apps/finance')
  await expect(page.getByRole('heading', { name: 'Application unavailable' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Finance', exact: true })).toHaveCount(0)
  await page.goto(workspacePath + '/apps/inventory')
  await expect(page.getByRole('heading', { name: 'Included in your plan' })).toBeVisible()
})
