import { expect, test } from '@playwright/test'
import { workspaceEndpoint, workspacePath, workspaceSession } from './fixtures.js'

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
  await expect(page.getByRole('heading', { name: /Good (morning|afternoon|evening), Test/ })).toBeVisible()
})
