import { expect, test } from '@playwright/test'
import { businessModules, createCatalogue } from '../src/modules/subscriptions/data/subscriptionConfiguration.js'
import { mockCheckout, organisationId, savedSelection } from './fixtures/checkout.js'

const mainLinks = [
  ['Home', '/'], ['Product', '/product'], ['Industries', '/industries'], ['Pricing', '/pricing'], ['Contact', '/contact'],
]

async function expectCatalogueAnchor(page) {
  const modules = page.locator('#modules')
  await expect(page).toHaveURL(/\/product#modules$/)
  await expect(modules).toBeFocused()
  await expect.poll(() => modules.evaluate(section => Math.round(section.getBoundingClientRect().top)))
    .toBeGreaterThanOrEqual(75)
  await expect(modules.getByRole('heading', { name: 'Everything works together.' })).toBeInViewport()
}

test('desktop navigation and Home shortcut open the glass, static module catalogue', async ({ page }) => {
  await mockCheckout(page, { signedOut: true })
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto('/', { waitUntil: 'domcontentloaded' })

  const navbar = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(navbar.getByRole('list').getByRole('link')).toHaveText(mainLinks.map(([name]) => name))
  for (const [name, href] of mainLinks) {
    await expect(navbar.getByRole('link', { name, exact: true })).toHaveAttribute('href', href)
  }
  await page.getByRole('link', { name: 'View all modules' }).click()
  await expectCatalogueAnchor(page)

  const catalogue = page.getByRole('list', { name: 'STOXA modules' })
  await expect(catalogue.getByRole('listitem')).toHaveCount(15)
  for (const name of ['Point of Sale', 'Inventory', 'Human Resources', 'Flow', 'Spaces', 'Insights']) {
    await expect(catalogue.getByRole('heading', { name, exact: true })).toBeVisible()
  }
  await expect(catalogue.getByRole('heading', { name: /^(Account|Organisation|Subscription|Settings)$/ })).toHaveCount(0)
  await expect(catalogue.getByText(/^(Preview|Available)$/)).toHaveCount(0)
  await expect(catalogue.locator('button, a')).toHaveCount(0)
  await expect(page.locator('#public-content')).toHaveCSS('color', 'rgb(201, 194, 227)')
  const capabilities = page.getByRole('tablist', { name: 'Platform architecture' })
  await capabilities.getByRole('tab', { name: 'Organization' }).press('ArrowRight')
  await expect(capabilities.getByRole('tab', { name: 'Workspace' })).toBeFocused()
  await expect(page.getByRole('heading', { name: 'A workspace unique to every employee.' })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Example purchasing and fulfilment process' }).getByRole('listitem')).toHaveCount(5)
})

test('direct module links and legacy Features clear the header', async ({ page }) => {
  await mockCheckout(page, { signedOut: true })
  await page.goto('/product', { waitUntil: 'domcontentloaded' })
  await page.getByRole('link', { name: 'Explore Platform', exact: true }).click()
  await expect(page.locator('#platform')).toBeFocused()
  await page.goto('/product#modules', { waitUntil: 'domcontentloaded' })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expectCatalogueAnchor(page)
  await page.goto('/features', { waitUntil: 'domcontentloaded' })
  await expectCatalogueAnchor(page)
})

test('mobile industry showcase, search and category filters update one panel and reach the interactive demo', async ({ page }) => {
  await mockCheckout(page, { signedOut: true })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/industries', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeHidden()
  await page.getByRole('button', { name: 'Open menu' }).click()
  const menu = page.getByRole('navigation', { name: 'Mobile navigation' })
  await expect(menu.getByRole('list').getByRole('link')).toHaveText(mainLinks.map(([name]) => name))
  await menu.getByRole('link', { name: 'Product', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'One platform. Built differently.' })).toBeVisible()
  await page.getByRole('button', { name: 'Open menu' }).click()
  await menu.getByRole('link', { name: 'Industries', exact: true }).click()

  const tabs = page.getByRole('tablist', { name: 'Industry showcase', exact: true })
  const panel = page.getByRole('tabpanel')
  await expect(tabs.getByRole('tab', { name: 'Retail' })).toHaveAttribute('aria-selected', 'true')
  await expect(panel.getByRole('heading', { name: 'Keep the shop floor and stockroom in sync.' })).toBeVisible()
  await tabs.getByRole('tab', { name: 'Retail' }).press('ArrowRight')
  await expect(tabs.getByRole('tab', { name: 'Wholesale' })).toBeFocused()
  await expect(panel.getByRole('list', { name: 'Relevant applications' })).toContainText('Warehouse')
  expect(await tabs.evaluate(list => list.scrollWidth > list.clientWidth)).toBe(true)
  expect(await page.locator('html').evaluate(root => root.scrollWidth <= root.clientWidth)).toBe(true)
  const search = page.getByRole('searchbox', { name: 'Search industries' })
  await search.fill('greenhouse')
  await expect(page.getByText('No matching industries.', { exact: false })).toBeVisible()
  await search.fill('clinic')
  const categories = page.getByRole('group', { name: 'Industry categories' })
  await categories.getByRole('button', { name: 'Commerce', exact: true }).click()
  await expect(page.getByText('No matching industries.', { exact: false })).toBeVisible()
  await categories.getByRole('button', { name: 'Services & Institutions', exact: true }).click()
  const directory = page.getByRole('list', { name: 'Industries', exact: true })
  await expect(directory.getByRole('listitem')).toHaveCount(1)
  await directory.getByRole('button', { name: 'Healthcare' }).click()
  await expect(tabs.getByRole('tab', { name: 'Healthcare' })).toBeFocused()
  await expect(panel.getByRole('heading', { name: 'Make supply replenishment easier to coordinate.' })).toBeVisible()
  await expect.poll(() => panel.getByRole('img').evaluate(image => image.naturalWidth)).toBeGreaterThan(0)
  await panel.getByRole('link', { name: 'View Demo' }).click()
  await expect(page).toHaveURL(/\/demo$/)
  await expect(page.getByRole('complementary', { name: 'Interactive Demo controls' })).toBeVisible()
})

test('FAQ links and old anchors land on a keyboard-operated Contact accordion', async ({ page }) => {
  await mockCheckout(page, { signedOut: true })
  await page.route('**/api/subscription/configuration', route => route.fulfill({ json: createCatalogue() }))
  await page.goto('/pricing#pricing-faq', { waitUntil: 'domcontentloaded' })
  await expect(page).toHaveURL(/\/contact#faq$/)
  await expect(page.locator('#faq')).toBeFocused()
  await page.goto('/#faq', { waitUntil: 'domcontentloaded' })
  await expect(page).toHaveURL(/\/contact#faq$/)

  const faq = page.getByRole('region', { name: 'Frequently asked questions' })
  const billing = faq.locator('summary').filter({ hasText: 'How does billing work?' })
  await billing.press('Enter')
  await expect(faq.getByText(/Annual base plans save 20%/)).toBeVisible()
  const trial = faq.locator('summary').filter({ hasText: 'How does the Enterprise trial work?' })
  await trial.press('Space')
  await expect(faq.getByText(/5 months.*KES 50/)).toBeVisible()
  await expect(faq.getByText(/Annual base plans save 20%/)).toBeHidden()

  await page.setViewportSize({ width: 390, height: 844 })
  for (const route of ['/', '/pricing']) {
    await page.goto(route, { waitUntil: 'domcontentloaded' })
    await page.getByRole('link', { name: 'View FAQs', exact: true }).click()
    await expect(page).toHaveURL(/\/contact#faq$/)
    await expect(page.locator('#faq')).toBeFocused()
  }
})

test('industry pricing handoff preserves the verified plan, annual cycle, and extra quantities in onboarding', async ({ page }) => {
  await mockCheckout(page, { signedOut: true })
  const catalogue = createCatalogue({
    enabled: true, released: businessModules.map(module => module.code), starterWarehouses: 0, taxMode: 'EXCLUSIVE', taxBps: 0,
  })
  await page.route('**/api/subscription/configuration', route => route.fulfill({ json: catalogue }))
  await page.route('**/api/auth/organisation/signup', route => route.fulfill({ status: 202, json: {
    nextStep: 'VERIFY_EMAIL', challengeId: 'industry-signup', expiresAt: new Date(Date.now() + 600000).toISOString(),
  } }))
  await page.route('**/api/auth/organisation/email-verification/verify', route => route.fulfill({ json: {
    nextStep: 'REGISTER_ORGANISATION', accountStatus: 'ACTIVE', emailVerified: true, csrfToken: 'test-csrf',
  } }))
  await page.route('**/api/organisations', route => route.fulfill({ status: 201, json: {
    organisationId, membership: { role: 'OWNER', status: 'ACTIVE' }, onboarding: { nextStep: 'CHOOSE_PLAN' },
  } }))
  await page.route('**/api/organisations/' + organisationId + '/subscription', route => {
    if (route.request().method() !== 'POST') return route.fallback()
    const payload = route.request().postDataJSON()
    return route.fulfill({ json: {
      organisationId, ...savedSelection(payload.planCode, payload.billingCycle), configurationStage: 'CONFIGURATION',
    } })
  })

  await page.goto('/industries', { waitUntil: 'domcontentloaded' })
  const tabs = page.getByRole('tablist', { name: 'Industry showcase', exact: true })
  await expect(page.getByRole('link', { name: 'Configure this plan' })).toBeVisible()
  await tabs.getByRole('tab', { name: 'Wholesale', exact: true }).click()
  await expect(page.getByText(/5 users add-on.*1 warehouse add-on/)).toBeVisible()
  await expect(page.getByText(/KES 6,249/)).toBeVisible()
  await tabs.getByRole('tab', { name: 'Logistics', exact: true }).click()
  await page.getByRole('link', { name: 'Configure this plan' }).click()
  await expect(page).toHaveURL(/\/pricing\?plan=GROWTH#build-subscription$/)

  const configurator = page.locator('#build-subscription')
  await expect(configurator.getByRole('radio', { name: /^Growth/ })).toBeChecked()
  await expect(configurator).toBeFocused()
  await expect(configurator.getByRole('heading', { name: 'Configure your plan', exact: true })).toBeInViewport()
  await configurator.getByRole('group', { name: 'Studio billing cycle' }).getByRole('button', { name: /^Annual/ }).click()
  const quantities = [['Total Users', '28'], ['Total Branches', '6'], ['Total Registers', '12']]
  for (const [label, quantity] of quantities) {
    await configurator.getByRole('spinbutton', { name: label, exact: true }).fill(quantity)
  }
  await configurator.getByRole('link', { name: 'Continue with this plan' }).filter({ visible: true }).click()
  await expect(page).toHaveURL(/\/create-account\?plan=GROWTH$/)
  await expect(page.getByText(/You selected Growth/)).toBeVisible()

  for (const [label, value] of [
    ['First name', 'Test'], ['Username', 'industry.owner'], ['Last name', 'Owner'],
    ['Email address', 'owner@example.test'], ['Phone number', '+254712345678'],
    ['Create password', 'ExamplePassword1!'], ['Confirm password', 'ExamplePassword1!'],
  ]) {
    await page.getByLabel(label, { exact: true }).fill(value)
  }
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Create Account', exact: true }).click()
  await page.getByLabel('Verification code', { exact: true }).fill('123456')
  for (const [label, value] of [
    ['Organisation name', 'Test organisation'], ['Organisation type', 'Limited company'], ['Industry', 'Transport and logistics'],
    ['Country code', 'KE'], ['Business email', 'ops@example.test'], ['Business phone', '+254712345678'],
    ['Business address', 'Test address, Nairobi'],
  ]) {
    await page.getByLabel(label, { exact: true }).fill(value)
  }
  await page.getByRole('button', { name: 'Review details', exact: true }).click()
  await page.getByRole('button', { name: 'Register Organisation', exact: true }).click()
  await page.getByRole('link', { name: 'Continue to plans' }).click()
  await expect(page.getByRole('radio', { name: 'Growth', exact: true })).toBeChecked()
  await page.getByRole('button', { name: 'Continue to billing' }).click()
  await expect(page.getByRole('radio', { name: 'Annually' })).toBeChecked()
  await page.getByRole('button', { name: 'Continue to Configuration' }).click()
  for (const [label, quantity] of [['Additional User', '3'], ['Additional Branch', '1'], ['Additional POS Register', '2']]) {
    await expect(page.getByRole('spinbutton', { name: label, exact: true })).toHaveValue(quantity)
  }
})
