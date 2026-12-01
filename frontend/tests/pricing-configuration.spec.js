import { expect, test } from '@playwright/test'
import { calculateConfiguration, createCatalogue } from '../src/modules/subscriptions/data/subscriptionConfiguration.js'
import { mockCheckout, organisationId, savedSelection } from './fixtures/checkout.js'

test('revised pricing shows KES 50 verification and updates the configuration on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/preview/site/pricing')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pricing')
  const plans = page.locator('#subscription-plans')
  await expect(plans.getByRole('article')).toHaveCount(4)
  await expect(plans.getByText(/KES 50 card verification/)).toBeVisible()
  const billing = page.getByRole('group', { name: 'Plan billing cycle' })
  await billing.getByText('Annually', { exact: true }).click()
  await expect(plans.getByText('KES 28,790.40', { exact: true })).toBeVisible()

  const configurator = page.locator('#build-subscription')
  const warehouses = configurator.getByRole('spinbutton', { name: 'Additional Warehouse' })
  await expect(warehouses).toBeDisabled()
  await configurator.getByRole('checkbox', { name: /^Warehouse/ }).check()
  await warehouses.fill('2')
  await expect(configurator.getByRole('region', { name: 'Subscription estimate' })
    .getByText('1 selected add-ons', { exact: false })).toBeVisible()
  await page.reload()
  await expect(warehouses).toHaveValue('2')
  await expect(billing.getByRole('radio', { name: 'Annually' })).toBeChecked()
  expect(await page.locator('html').evaluate(root => root.scrollWidth)).toBeLessThanOrEqual(390)
})

test('local pricing hands the selection to onboarding and payment requires a confirmed quote', async ({ page }) => {
  await page.goto('/preview/site/pricing')
  await page.getByRole('group', { name: 'Plan billing cycle' }).getByText('Annually', { exact: true }).click()
  await page.locator('#subscription-plans').getByRole('link', { name: 'Choose Growth' }).click()
  await expect(page.getByLabel('Username')).toHaveValue('amani.mwangi')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Create Account', exact: true }).click()
  await page.getByLabel('Verification code', { exact: true }).fill('482931')
  await page.getByRole('button', { name: 'Review details', exact: true }).click()
  await page.getByRole('button', { name: 'Register Organisation', exact: true }).click()
  await page.getByRole('link', { name: 'Continue to plans' }).click()
  await expect(page.getByRole('radio', { name: 'Growth', exact: true })).toBeChecked()
  await page.getByRole('button', { name: 'Continue to billing' }).click()
  await expect(page.getByRole('radio', { name: 'Annually' })).toBeChecked()
  await page.getByRole('button', { name: 'Continue to Configuration' }).click()
  await expect(page.getByRole('heading', { name: 'Make STOXA yours.' })).toBeVisible()
  await page.getByRole('button', { name: 'Skip Configuration' }).click()
  await expect(page.getByRole('heading', { name: 'Review your subscription.' })).toBeVisible()
  await expect(page.getByText('This is a local estimate. Payment requires a backend-confirmed quote.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Edit subscription', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Back', exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Selected add-ons', exact: true })).toHaveCount(0)
  const modules = page.getByRole('region', { name: 'Included modules' })
  await expect(modules.getByRole('listitem')).toHaveCount(9)
  await expect(modules.getByText('Procurement', { exact: true })).toBeVisible()
  await expect(modules.getByText(/forthcoming/i)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Continue to Payment' })).toBeDisabled()
})


test('configured checkout sends the confirmed quote and backend amount', async ({ page }) => {
  const api = await mockCheckout(page)
  const catalogue = createCatalogue({ enabled: true, preorders: true, starterWarehouses: 0, taxMode: 'EXCLUSIVE', taxBps: 0 })
  const orgPath = '**/api/organisations/' + organisationId
  let state
  await page.route('**/api/subscription/configuration', route => route.fulfill({ json: catalogue }))
  await page.route(orgPath + '/subscription', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { subscription: api.selection } })
    const payload = route.request().postDataJSON()
    expect(payload.configurationVersion).toBe(catalogue.version)
    api.selection = { ...savedSelection(payload.planCode, payload.billingCycle), configurationStage: 'CONFIGURATION' }
    api.step = 'COMPLETE_PAYMENT'
    return route.fulfill({ json: { organisationId, ...api.selection } })
  })
  await page.route(orgPath + '/subscription/configuration', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { configuration: state } })
    const payload = route.request().postDataJSON()
    if (payload.action === 'configure') {
      const breakdown = calculateConfiguration(catalogue, payload.configuration)
      state = { stage: 'REVIEW', draft: payload.configuration, quote: {
        id: 'configured-quote', version: catalogue.version, currency: 'KES', arrangement: 'PAID',
        amountDueMinor: breakdown.totalMinor, breakdown, termsVersion: 'configured-terms',
        expiresAt: new Date(Date.now() + 600_000).toISOString(),
      } }
    } else {
      expect(payload).toEqual({ action: 'confirm', quoteId: state.quote.id, accepted: true, termsVersion: state.quote.termsVersion })
      state.stage = 'PAYMENT'
      state.quote.consent = { confirmedAt: new Date().toISOString() }
      api.selection.configurationStage = 'PAYMENT'
    }
    return route.fulfill({ json: { configuration: state } })
  })
  await page.route(orgPath + '/payments/quote?**', route => {
    expect(route.request().url()).toContain('configurationQuoteId=configured-quote')
    return route.fulfill({ json: {
      configurationQuoteId: state.quote.id, planCode: state.draft.planCode, billingCycle: state.draft.billingCycle,
      currency: 'KES', amountMinor: state.quote.amountDueMinor, methods: [{ method: 'CARD', available: true }],
    } })
  })

  await page.goto('/choose-plan')
  await expect(page.getByRole('heading', { name: 'Choose your subscription.' })).toBeVisible()
  await page.getByRole('radio', { name: 'Starter', exact: true }).check()
  await page.getByRole('button', { name: 'Continue to billing' }).click()
  await page.getByRole('button', { name: 'Continue to Configuration' }).click()
  await page.getByRole('spinbutton', { name: 'Additional User' }).fill('2')
  await page.getByRole('button', { name: 'Continue to Review' }).click()
  const addons = page.getByRole('region', { name: 'Selected add-ons' })
  await expect(addons.getByText('Additional User', { exact: true })).toBeVisible()
  await expect(addons.getByText('Quantity 2', { exact: true })).toBeVisible()
  await expect(addons.getByText('KES 400', { exact: true })).toBeVisible()
  const submit = page.getByRole('button', { name: 'Continue to Payment' })
  await expect(submit).toBeDisabled()
  await page.getByRole('checkbox').check()
  await submit.click()
  await page.getByRole('radio', { name: 'Debit or credit card' }).check()
  await page.getByRole('button', { name: 'Continue with card' }).click()
  await expect(page.getByRole('heading', { name: 'Payment status', exact: true })).toBeVisible()
  expect(api.starts).toHaveLength(1)
  expect(api.starts[0]).toMatchObject({ configurationQuoteId: 'configured-quote', expectedAmountMinor: 339_900 })
})


test('comparison links, billing and add-on choices share pricing state on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto('/preview/site/pricing')
  const plans = page.locator('#subscription-plans')
  await plans.getByRole('link', { name: 'Compare plans', exact: true }).click()
  await expect(page).toHaveURL(/#platform-comparison$/)
  const comparison = page.locator('#platform-comparison')
  await expect(comparison).toBeFocused()
  await expect(comparison.getByRole('columnheader')).toHaveCount(5)
  await comparison.getByRole('group', { name: 'Comparison billing cycle' }).getByText('Annually', { exact: true }).click()
  await expect(plans.getByText('KES 28,790.40', { exact: true })).toBeVisible()
  await comparison.getByRole('button', { name: 'Supply Chain Management', exact: true }).press('Enter')
  await comparison.getByRole('button', { name: 'Configure Warehouse for Starter, KES 15,000', exact: true }).click()
  const configurator = page.locator('#build-subscription')
  const warehouse = configurator.getByRole('checkbox', { name: /^Warehouse/ })
  await expect(warehouse).toBeChecked()
  await expect(warehouse).toBeFocused()
  await page.locator('#module-addons').getByRole('button', { name: 'Remove Warehouse', exact: true }).click()
  await expect(warehouse).not.toBeChecked()
  await comparison.getByRole('link', { name: 'Back to plans', exact: true }).click()
  await expect(page).toHaveURL(/#subscription-plans$/)
  await expect(plans).toBeFocused()
  await plans.getByRole('link', { name: 'Configure Growth', exact: true }).click()
  await expect(page).toHaveURL(/#build-subscription$/)
  await expect(configurator.getByRole('radio', { name: /^Growth/ })).toBeChecked()
})

test('mobile comparison switches its visible pair and the estimate link leads to the total', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/preview/site/pricing#platform-comparison')
  const comparison = page.locator('#platform-comparison')
  await expect(comparison.getByRole('columnheader')).toHaveCount(3)
  const secondPlan = comparison.getByLabel('Compare plan 2')
  await secondPlan.focus()
  await secondPlan.selectOption('ENTERPRISE')
  await expect(secondPlan).toBeFocused()
  await expect(comparison.getByRole('link', { name: 'Choose Enterprise', exact: true })).toBeVisible()
  await expect(comparison.getByRole('link', { name: 'Choose Growth', exact: true })).toHaveCount(0)
  await comparison.getByRole('checkbox', { name: 'Differences only' }).check()
  await expect(comparison.getByRole('rowheader', { name: 'Capacity expansion', exact: true })).toHaveCount(0)
  await expect(comparison.getByRole('rowheader', { name: 'Branches', exact: true })).toBeVisible()
  await comparison.getByRole('button', { name: 'Collapse all', exact: true }).click()
  await expect(comparison.getByRole('rowheader', { name: 'Branches', exact: true })).toHaveCount(0)
  await page.getByRole('navigation', { name: 'Pricing sections' }).getByRole('link', { name: 'Configure', exact: true }).click()
  await page.getByRole('spinbutton', { name: 'Additional User' }).fill('2')
  await page.getByRole('link', { name: 'View estimate', exact: true }).click()
  await expect(page).toHaveURL(/#configuration-estimate$/)
  await expect(page.locator('#configuration-estimate').getByText('KES 3,399', { exact: true })).toBeVisible()
  expect(await page.locator('html').evaluate(root => root.scrollWidth)).toBeLessThanOrEqual(390)
})
