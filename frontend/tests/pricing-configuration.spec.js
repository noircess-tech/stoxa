import { expect, test } from '@playwright/test'
import { businessModules, calculateConfiguration, createCatalogue } from '../src/modules/subscriptions/data/subscriptionConfiguration.js'
import { mockCheckout, organisationId, savedSelection } from './fixtures/checkout.js'

test('disabled expanded pricing uses the same published plans on Home, Pricing, FAQ and onboarding', async ({ page }) => {
  await mockCheckout(page)
  await page.route('**/api/subscription/configuration', route => route.fulfill({ json: createCatalogue() }))
  const growth = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Growth', exact: true }) })
  await page.goto('/')
  await expect(growth.getByText('15', { exact: true })).toBeVisible()
  await expect(growth.getByText('Branches', { exact: true })).toHaveCount(0)

  await page.goto('/pricing?plan=GROWTH#build-subscription')
  await expect(growth.getByText('15', { exact: true })).toBeVisible()
  await expect(page.getByRole('rowheader', { name: 'Users', exact: true })).toBeVisible()
  await expect(page.getByRole('rowheader', { name: 'Branches', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Configure Growth', exact: true })).toHaveCount(0)
  await expect(page.getByRole('tab', { name: 'Capacity Add-ons' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Subscription add-ons', exact: true })).toBeVisible()

  await page.goto('/contact#faq')
  await page.locator('summary').filter({ hasText: 'What plans are available?' }).click()
  await expect(page.getByText(/Growth includes 6 modules and 15 users/)).toBeVisible()
  await page.goto('/choose-plan?plan=GROWTH')
  await expect(page.getByRole('radio', { name: 'Growth', exact: true })).toBeChecked()
  await expect(page.getByText('15 users · 6 modules', { exact: true })).toBeVisible()
})

test('expanded plans with unreleased modules are blocked in the catalogue and plan selection', async ({ page }) => {
  await mockCheckout(page)
  const catalogue = createCatalogue({ enabled: true, released: ['INVENTORY'], taxMode: 'EXCLUSIVE', taxBps: 1600 })
  await page.route('**/api/subscription/configuration', route => route.fulfill({ json: catalogue }))
  await page.goto('/pricing')
  const cards = page.locator('#subscription-plans')
  await expect(cards.getByText('Currently unavailable for checkout', { exact: true })).toHaveCount(4)
  await expect(cards.getByRole('link', { name: 'Choose Starter', exact: true })).toHaveCount(0)
  await page.goto('/choose-plan?plan=STARTER')
  await expect(page.getByRole('radio', { name: 'Starter', exact: true })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Continue to billing' })).toBeDisabled()
})

test('revised pricing shows KES 50 verification and updates the configuration on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/preview/site/pricing')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pricing')
  const plans = page.locator('#subscription-plans')
  await expect(plans.getByRole('article')).toHaveCount(4)
  await expect(plans.getByText(/KES 50 card verification/)).toBeVisible()
  const billing = page.getByRole('group', { name: 'Plan billing cycle' })
  await billing.getByRole('button', { name: /^Annual/ }).click()
  await expect(plans.getByText('KES 28,790.40', { exact: true })).toBeVisible()

  const configurator = page.locator('#build-subscription')
  const users = configurator.getByRole('spinbutton', { name: 'Total Users' })
  await users.fill('7')
  await users.blur()
  await expect(configurator.getByRole('region', { name: 'Your subscription' }).getByText('+2 added')).toBeVisible()
  await page.reload()
  await expect(users).toHaveValue('7')
  await expect(billing.getByRole('button', { name: /^Annual/ })).toHaveAttribute('aria-pressed', 'true')
  expect(await page.locator('html').evaluate(root => root.scrollWidth)).toBeLessThanOrEqual(390)
})

test('local pricing hands the selection to onboarding and payment requires a confirmed quote', async ({ page }) => {
  await page.goto('/preview/site/pricing')
  await page.getByRole('group', { name: 'Plan billing cycle' }).getByRole('button', { name: /^Annual/ }).click()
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
  const catalogue = createCatalogue({ enabled: true, preorders: true, starterWarehouses: 0, taxMode: 'EXCLUSIVE', taxBps: 1600 })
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
      state.acceptedAt = new Date().toISOString()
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
  await expect(page.getByRole('radio', { name: 'Debit or credit card' })).toBeVisible()
  await page.reload()
  await page.getByRole('radio', { name: 'Debit or credit card' }).check()
  await expect(page.getByText('KES 3,942.84', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Continue with card' }).click()
  await expect(page.getByRole('heading', { name: 'Payment status', exact: true })).toBeVisible()
  expect(api.starts).toHaveLength(1)
  expect(api.starts[0]).toMatchObject({ configurationQuoteId: 'configured-quote', expectedAmountMinor: 394_284 })
})


test('comparison links, billing and add-on choices share pricing state on desktop', async ({ page }) => {
  await mockCheckout(page, { signedOut: true })
  const catalogue = createCatalogue({ enabled: true, released: businessModules.map(module => module.code), starterWarehouses: 0,
    taxMode: 'EXCLUSIVE', taxBps: 0 })
  await page.route('**/api/subscription/configuration', route => route.fulfill({ json: catalogue }))
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto('/pricing')
  const plans = page.locator('#subscription-plans')
  await plans.getByRole('link', { name: 'Compare plans', exact: true }).click()
  await expect(page).toHaveURL(/#platform-comparison$/)
  const comparison = page.locator('#platform-comparison')
  await expect(comparison).toBeFocused()
  await expect(comparison.getByRole('columnheader')).toHaveCount(5)
  await expect(comparison.getByRole('rowheader')).toHaveCount(3)
  await expect(comparison.getByRole('rowheader', { name: 'Warehouses', exact: true })).toHaveCount(0)
  await page.getByRole('group', { name: 'Plan billing cycle' }).getByRole('button', { name: /^Annual/ }).click()
  await expect(plans.getByText('KES 28,790.40', { exact: true })).toBeVisible()
  await expect(comparison.getByRole('columnheader').getByText('KES 28,790.40', { exact: true })).toBeVisible()
  await comparison.getByRole('tab', { name: 'Capacity', exact: true }).press('ArrowRight')
  const modules = comparison.getByRole('tab', { name: 'Business Modules', exact: true })
  await expect(modules).toBeFocused()
  await expect(modules).toHaveAttribute('aria-selected', 'true')
  await comparison.getByRole('button', { name: 'Configure Warehouse for Starter, KES 15,000', exact: true }).click()
  const configurator = page.locator('#build-subscription')
  const addon = configurator.getByRole('list', { name: 'Selected module add-ons' })
  await expect(addon).toContainText('Warehouse')
  await expect(configurator).toBeFocused()
  await addon.getByRole('button', { name: 'Remove Warehouse', exact: true }).click()
  await expect(addon).toHaveCount(0)
  await comparison.getByRole('tab', { name: 'Capacity Add-ons' }).click()
  await comparison.getByRole('button', { name: 'Configure Additional User for Starter, KES 2,000', exact: true }).click()
  await expect(configurator.getByRole('spinbutton', { name: 'Total Users', exact: true })).toBeFocused()
  await comparison.getByRole('link', { name: 'Back to plans', exact: true }).click()
  await expect(page).toHaveURL(/#subscription-plans$/)
  await expect(plans).toBeFocused()
  await plans.getByRole('link', { name: 'Configure Growth', exact: true }).click()
  await expect(page).toHaveURL(/#build-subscription$/)
  await expect(configurator.getByRole('radio', { name: /^Growth/ })).toBeChecked()
})

test('mobile comparison selects plans, explains capabilities, filters, and resets independently of the estimate', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/preview/site/pricing#platform-comparison')
  const comparison = page.locator('#platform-comparison')
  await expect(comparison.getByRole('columnheader')).toHaveCount(5)
  await expect(comparison.getByText('4 of 4 plans selected')).toBeVisible()
  const planSelector = comparison.getByRole('group', { name: 'Select plans to compare' })
  await planSelector.getByRole('button', { name: 'Growth', exact: true }).click()
  await planSelector.getByRole('button', { name: 'Business', exact: true }).press('Space')
  await expect(comparison.getByRole('columnheader')).toHaveCount(3)
  await expect(comparison.getByRole('link', { name: 'Choose Enterprise', exact: true })).toBeVisible()
  await expect(comparison.getByRole('link', { name: 'Choose Growth', exact: true })).toHaveCount(0)
  const starter = planSelector.getByRole('button', { name: 'Starter', exact: true })
  await expect(starter).toHaveAttribute('aria-disabled', 'true')
  await starter.press('Enter')
  await expect(starter).toHaveAttribute('aria-pressed', 'true')
  await expect(comparison.getByText('2 of 4 plans selected')).toBeVisible()
  await expect(comparison.getByRole('rowheader', { name: 'Branches', exact: true })).toBeVisible()
  const branches = comparison.locator('summary').filter({ hasText: 'Branches' })
  await branches.press('Enter')
  await expect(comparison.getByText('The number of business locations included for one organisation.')).toBeVisible()

  await comparison.getByRole('tab', { name: 'Platform Capabilities' }).click()
  for (const capability of ['Flow', 'Spaces', 'Insights']) {
    await expect(comparison.getByRole('rowheader', { name: capability, exact: true })).toBeVisible()
  }
  const differences = comparison.getByRole('checkbox', { name: 'Differences only' })
  await differences.press('Space')
  await expect(comparison.getByText('No differences in platform capabilities')).toBeVisible()
  await comparison.getByRole('button', { name: 'Reset comparison' }).click()
  await expect(comparison.getByRole('columnheader')).toHaveCount(5)
  await expect(differences).not.toBeChecked()
  await expect(comparison.getByRole('tab', { name: 'Capacity', exact: true })).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('navigation', { name: 'Pricing sections' }).getByRole('link', { name: 'Configure', exact: true }).click()
  await page.getByRole('spinbutton', { name: 'Total Users' }).fill('7')
  await expect(page.getByRole('region', { name: 'Your subscription' }).getByText('KES 3,399', { exact: true })).toBeVisible()
  expect(await page.locator('html').evaluate(root => root.scrollWidth)).toBeLessThanOrEqual(390)
})
