import { expect, test } from '@playwright/test'
import { businessModules, createCatalogue } from '../src/modules/subscriptions/data/subscriptionConfiguration.js'
import { mockCheckout } from './fixtures/checkout.js'

async function openPricingWithTrial(page, enabled, configurationEnabled = true) {
  await mockCheckout(page, { signedOut: true })
  const catalogue = createCatalogue({
    enabled: configurationEnabled,
    released: businessModules.map(module => module.code),
    starterWarehouses: 0,
    taxMode: 'DISABLED',
    taxBps: 0,
  })
  await page.route('**/api/subscription/configuration', route => route.fulfill({
    json: { ...catalogue, trialOffer: { enabled, durationMonths: 1 } },
  }))
  await page.goto('/pricing')
  return page.locator('#subscription-plans article').filter({ has: page.getByRole('heading', { name: 'Enterprise', exact: true }) })
}

test('enabled Enterprise offer appears on the card and in the comparison', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const card = await openPricingWithTrial(page, true)
  await expect(card.getByText('Free trial available', { exact: true })).toBeVisible()
  await expect(card).toHaveClass(/pricing-card--trial/)
  await expect(card).toHaveCSS('animation-name', 'none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(card).toHaveCSS('animation-name', 'stoxa-trial-perimeter, stoxa-trial-breathing')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(card).toHaveCSS('animation-name', 'none')
  await expect(page.locator('#subscription-plans').getByText(/KES 50 payment-method verification charge/)).toBeVisible()

  const comparison = page.locator('#platform-comparison')
  await comparison.getByRole('tab', { name: 'Platform Capabilities' }).click()
  const row = comparison.getByRole('row', { name: /Enterprise free trial/ })
  await expect(row).toContainText('Eligibility required')
  await row.locator('summary').click()
  await expect(row).toContainText('1 calendar month')
  expect(await page.locator('html').evaluate(root => root.scrollWidth)).toBeLessThanOrEqual(390)
})

test('disabled Enterprise offer leaves the card and comparison unpromoted', async ({ page }) => {
  const card = await openPricingWithTrial(page, false)
  await expect(card.getByText('Free trial available', { exact: true })).toHaveCount(0)
  await expect(card).not.toHaveClass(/pricing-card--trial/)
  await expect(page.locator('#subscription-plans').getByText(/payment-method verification charge/)).toHaveCount(0)
  const comparison = page.locator('#platform-comparison')
  await comparison.getByRole('tab', { name: 'Platform Capabilities' }).click()
  await expect(comparison.getByRole('rowheader', { name: 'Enterprise free trial' })).toHaveCount(0)
})

test('published base plans still show an enabled Enterprise offer', async ({ page }) => {
  const card = await openPricingWithTrial(page, true, false)
  await expect(card.getByText('Free trial available', { exact: true })).toBeVisible()
  await expect(card).toHaveClass(/pricing-card--trial/)
  const comparison = page.locator('#platform-comparison')
  await comparison.getByRole('tab', { name: 'Platform Capabilities' }).click()
  await expect(comparison.getByRole('rowheader', { name: 'Enterprise free trial' })).toBeVisible()
})
