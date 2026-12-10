import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { mockCheckout, organisationId } from './fixtures/checkout.js'

test('sample inventory accepts manual barcodes without contacting the backend', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const api = []
  page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/')) api.push(request.url()) })
  await page.goto('/demo/apps/inventory')
  await expect(page.getByRole('heading', { name: 'Inventory', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Scan sample barcode' }).click()
  const scanner = page.getByRole('region', { name: 'Barcode scanner' })
  await expect(scanner.getByRole('button', { name: 'Use barcode' })).toBeDisabled()
  await scanner.getByLabel('Barcode', { exact: true }).fill('  OPS-1042  ')
  await scanner.getByRole('button', { name: 'Use barcode' }).click()
  await expect(page.getByRole('searchbox', { name: 'Search sample records' })).toHaveValue('OPS-1042')
  await expect(scanner).toHaveCount(0)
  expect(await page.locator('html').evaluate(root => root.scrollWidth)).toBeLessThanOrEqual(390)
  expect(api).toEqual([])
})

test('sample records adapt from table to cards and use a mobile bottom sheet', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/demo/apps/inventory')
  await expect(page.getByRole('table', { name: 'Sample records' })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Reference' })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByRole('table', { name: 'Sample records' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Open Stock receipt/ })).toBeVisible()
  const add = page.getByRole('button', { name: 'Add sample record' })
  await add.click()
  const sheet = page.getByRole('dialog', { name: 'Add sample record' })
  await expect(sheet).toBeVisible()
  const bounds = await sheet.boundingBox()
  expect(bounds.y + bounds.height).toBeCloseTo(844, 0)
  await sheet.getByLabel('Record name').fill('Responsive record')
  await sheet.getByRole('button', { name: 'Save sample record' }).click()
  await expect(sheet).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Open Responsive record' })).toBeVisible()
  expect(await page.locator('html').evaluate(root => root.scrollWidth)).toBeLessThanOrEqual(390)
  await add.click()
  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  await expect(add).toBeFocused()
})

test('sample record export downloads only explicitly selected sample data', async ({ page }) => {
  await page.goto('/demo/apps/inventory')
  await page.getByRole('link', { name: /Open Stock receipt/ }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download', exact: true }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('stoxa-sample-record.json')
  const data = JSON.parse(await readFile(await file.path(), 'utf8'))
  expect(data.sample).toBe(true)
  expect(data.title).toContain('Stock receipt')
  expect(data.reference).toMatch(/^OPS-/)
})

test('workspace automatically retries a failed read when connectivity returns', async ({ page, context }) => {
  const subscription = { planName: 'Starter', status: 'ACTIVE', billingCycle: 'MONTHLY', includedUsers: 5, moduleCodes: ['INVENTORY'] }
  await mockCheckout(page, { step: 'COMPLETE', subscription })
  let reads = 0, writes = 0
  page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/') && request.method() !== 'GET') writes++ })
  await page.route('**/api/organisations/' + organisationId + '/workspace', route => {
    reads++
    if (reads === 1) return route.fulfill({ status: 503, json: { code: 'UNAVAILABLE' } })
    return route.fulfill({ json: { organisation: { id: organisationId, name: 'Test organisation' }, subscription } })
  })
  await page.goto('/organisations/' + organisationId + '/dashboard')
  await expect(page.getByRole('heading', { name: 'Workspace details unavailable' })).toBeVisible()
  await context.setOffline(true)
  await expect(page.getByRole('button', { name: 'Check again' })).toBeDisabled()
  await expect(page.getByText('Reconnect to the internet to try again.')).toBeVisible()
  await context.setOffline(false)
  await expect(page.getByRole('navigation', { name: 'Workspace navigation' })).toBeVisible()
  expect(reads).toBeGreaterThanOrEqual(2)
  expect(writes).toBe(0)
})
