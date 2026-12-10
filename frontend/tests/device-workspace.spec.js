import { expect, test } from '@playwright/test'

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
