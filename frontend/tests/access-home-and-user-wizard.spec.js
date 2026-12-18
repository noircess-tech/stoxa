/* global document, getComputedStyle */
import { URL } from 'node:url'
import { expect, test } from '@playwright/test'
import { organisationId } from './fixtures/checkout.js'
import { workspacePath, workspaceSession } from '../src/modules/workspace/tests/fixtures.js'

const accessBase = `/api/organisations/${organisationId}/access`

const departmentsFixture = [
  { id: 'dept-fin', name: 'Finance Department', code: 'FIN', description: 'Accounting and treasury' },
  { id: 'dept-ops', name: 'Operations Department', code: 'OPS', description: 'Daily branch operations' },
]

const businessUnitsFixture = [
  { id: 'bu-nbo', name: 'Nairobi Branch', code: 'NBO', departmentId: 'dept-ops' },
  { id: 'bu-fin', name: 'Treasury Desk', code: 'TRS', departmentId: 'dept-fin' },
  { id: 'bu-hq', name: 'Shared Services HQ', code: 'HQ', departmentId: null },
]

const rolesFixture = [
  {
    id: 'role-org',
    name: 'Workspace Viewer',
    code: 'VIEWER',
    description: 'Organisation-wide read access',
    scopeType: 'ORGANISATION',
    modules: ['INVENTORY', 'SALES'],
    permissions: ['INVENTORY.ITEMS.RECORD.R'],
  },
  {
    id: 'role-dept',
    name: 'Department Approver',
    code: 'DEPT_APP',
    description: 'Requires a department assignment',
    scopeType: 'DEPARTMENT',
    modules: ['INVENTORY'],
    permissions: ['INVENTORY.ITEMS.RECORD.R', 'INVENTORY.ITEMS.RECORD.AP'],
  },
  {
    id: 'role-bu',
    name: 'Branch Supervisor',
    code: 'BU_SUP',
    description: 'Requires a business unit assignment',
    scopeType: 'BUSINESS_UNIT',
    modules: ['POINT_OF_SALE'],
    permissions: ['POS.ORDERS.RECORD.C'],
  },
]

const usersFixture = [
  { id: 'usr-1', firstName: 'Amina', lastName: 'Hassan', email: 'amina@example.test', status: 'ACTIVE' },
  { id: 'usr-2', firstName: 'Brian', lastName: 'Otieno', email: 'brian@example.test', status: 'INVITED' },
  { id: 'usr-3', firstName: 'Carol', lastName: 'Njeri', email: 'carol@example.test', status: 'PENDING' },
]

const moduleAssignmentsFixture = [
  { id: 'mod-1', moduleCode: 'INVENTORY', level: 'DEPARTMENT', scopeId: 'dept-ops' },
  { id: 'mod-2', moduleCode: 'SALES', level: 'ORGANISATION', scopeId: null },
  { id: 'mod-3', moduleCode: 'POINT_OF_SALE', level: 'BUSINESS_UNIT', scopeId: 'bu-nbo' },
]

async function mockAccessApis(page, { failUsers = false, failCreate = false } = {}) {
  const createdPayloads = []

  await page.route(`**${accessBase}/**`, async route => {
    const request = route.request()
    const url = new URL(request.url())
    const subPath = url.pathname.slice(accessBase.length)

    if (subPath === '/users' && request.method() === 'GET') {
      if (failUsers) return route.fulfill({ status: 500, json: { message: 'Failed to load users.' } })
      return route.fulfill({ json: { items: usersFixture } })
    }
    if (subPath === '/users' && request.method() === 'POST') {
      expect(request.headers()['x-csrf-token']).toBe('test-csrf')
      const body = request.postDataJSON()
      createdPayloads.push(body)
      if (failCreate) {
        return route.fulfill({ status: 409, json: { message: 'A user with this email already exists in the organisation.' } })
      }
      return route.fulfill({ status: 201, json: { user: { id: 'usr-new', ...body, status: 'INVITED' } } })
    }
    if (subPath === '/departments') return route.fulfill({ json: { items: departmentsFixture } })
    if (subPath === '/business-units') return route.fulfill({ json: { items: businessUnitsFixture } })
    if (subPath === '/roles') return route.fulfill({ json: { items: rolesFixture } })
    if (subPath === '/modules') return route.fulfill({ json: { items: moduleAssignmentsFixture } })

    return route.fulfill({ status: 404, json: { message: 'Not found' } })
  })

  return createdPayloads
}

test('Access Home displays single Overview card with real metrics, grouped Sprint 3 submodules, and responsive 3/2/1 column grid', async ({ page }) => {
  await workspaceSession(page)
  await mockAccessApis(page)

  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(`${workspacePath}/access`)

  await expect(page.getByRole('heading', { level: 1, name: 'Access', exact: true })).toBeVisible()
  await expect(page.getByText('Manage your organisation structure, module availability, roles, permissions, and users.')).toBeVisible()

  const overview = page.getByRole('region', { name: 'Overview', exact: true })
  await expect(overview).toBeVisible()
  await expect(overview.locator('dt', { hasText: 'Users' }).locator('..').locator('dd')).toHaveText('3')
  await expect(overview.locator('dt', { hasText: 'Departments' }).locator('..').locator('dd')).toHaveText('2')
  await expect(overview.locator('dt', { hasText: 'Business Units' }).locator('..').locator('dd')).toHaveText('3')
  await expect(overview.locator('dt', { hasText: 'Pending Invitations' }).locator('..').locator('dd')).toHaveText('2')
  await expect(overview.locator('dt', { hasText: 'Roles' }).locator('..').locator('dd')).toHaveText('3')
  await expect(overview.locator('dt', { hasText: 'Assigned Modules' }).locator('..').locator('dd')).toHaveText('3')

  const applications = page.getByRole('region', { name: 'Applications', exact: true })
  await expect(applications).toBeVisible()

  const orgGroup = applications.getByRole('region', { name: 'Organisational Structure', exact: true })
  const accessGroup = applications.getByRole('region', { name: 'Access Control', exact: true })
  await expect(orgGroup).toBeVisible()
  await expect(accessGroup).toBeVisible()

  // Icon + title only on each tile
  for (const label of ['Departments', 'Business Units', 'Modules']) {
    await expect(orgGroup.getByRole('link', { name: label, exact: true })).toHaveText(label)
  }
  for (const label of ['Users', 'Roles', 'Permissions']) {
    await expect(accessGroup.getByRole('link', { name: label, exact: true })).toHaveText(label)
  }

  // Desktop: 3 columns
  const desktopCols = await orgGroup.getByRole('list').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)
  expect(desktopCols).toBe(3)

  // Tablet: 2 columns
  await page.setViewportSize({ width: 768, height: 900 })
  const tabletCols = await orgGroup.getByRole('list').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)
  expect(tabletCols).toBe(2)

  // Mobile: 1 column and no horizontal overflow
  await page.setViewportSize({ width: 375, height: 812 })
  const mobileCols = await orgGroup.getByRole('list').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)
  expect(mobileCols).toBe(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)

  // Tile routes to submodule
  await accessGroup.getByRole('link', { name: 'Users', exact: true }).click()
  await expect(page).toHaveURL(`${workspacePath}/access/users`)
})

test('Access Home shows error retry state without fabricating metrics when backend fails', async ({ page }) => {
  await workspaceSession(page)
  await mockAccessApis(page, { failUsers: true })

  await page.goto(`${workspacePath}/access`)
  const overview = page.getByRole('region', { name: 'Overview', exact: true })
  await expect(overview.locator('dt', { hasText: 'Users' }).locator('..').locator('dd')).toHaveText('—')
  await expect(overview.getByRole('button', { name: 'Retry' })).toBeVisible()
})

test('Create User wizard enforces Sprint 3 validation, step tracker navigation with green ticks, hierarchy pruning, text-only buttons, and real submission', async ({ page }) => {
  await workspaceSession(page)
  const createdPayloads = await mockAccessApis(page)

  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(`${workspacePath}/access/users/new`)

  // Unified STOXA wizard container wraps stepper + form + navigation
  const wizardContainer = page.locator('.stoxa-wizard-container')
  await expect(wizardContainer).toBeVisible()
  const tracker = wizardContainer.getByRole('navigation', { name: 'User creation progress' })
  await expect(tracker).toBeVisible()
  const desktopItems = tracker.locator('.stoxa-stepper-list > li')

  // No separate Back button anywhere
  await expect(page.getByRole('button', { name: /back/i })).toHaveCount(0)

  // Step 1: Personal details validation (active indicator = black pill)
  const step1Init = desktopItems.nth(0)
  await expect(step1Init).toHaveAttribute('data-state', 'current')
  await expect(step1Init).toHaveAttribute('aria-current', 'step')

  const continueBtn = wizardContainer.getByRole('button', { name: 'Continue', exact: true })
  await expect(continueBtn).toBeVisible()
  // No SVG icons inside wizard action button
  await expect(continueBtn.locator('svg')).toHaveCount(0)

  await continueBtn.click()
  // Validation error must not mark Step 1 completed
  await expect(step1Init).toHaveAttribute('data-state', 'current')
  await expect(page.getByText('Enter a first name.')).toBeVisible()
  await expect(page.getByText('Enter a last name.')).toBeVisible()
  await expect(page.getByText('Enter an email address.')).toBeVisible()
  await expect(page.getByText('Enter a phone number.')).toBeVisible()

  await page.getByLabel('First name').fill('Grace')
  await page.getByLabel('Last name').fill('Wanjiku')
  await page.getByLabel('Email address').fill('grace.wanjiku@example.test')
  await page.getByLabel('Phone number').fill('+254712345678')
  await continueBtn.click()

  // Step 2: Account setup; Step 1 shows green completion circle + white checkmark SVG
  const step1Item = desktopItems.nth(0)
  const step2Item = desktopItems.nth(1)
  await expect(step1Item).toHaveAttribute('data-complete', 'true')
  await expect(step1Item).toHaveAttribute('data-state', 'complete')
  await expect(step1Item.locator('.stoxa-stepper-circle svg')).toHaveCount(1)
  await expect(step2Item).toHaveAttribute('aria-current', 'step')
  await expect(step2Item).toHaveAttribute('data-state', 'current')

  // Upcoming steps (3-6) are disabled/not clickable triggers
  await expect(desktopItems.nth(2)).toHaveAttribute('data-state', 'upcoming')
  await expect(desktopItems.nth(2).locator('button')).toHaveCount(0)

  await page.getByLabel(/Username/).fill('invalid username!')
  await continueBtn.click()
  await expect(page.getByRole('alert').filter({ hasText: /Use 3–30 letters/ })).toBeVisible()

  await page.getByLabel(/Username/).fill('grace.wanjiku')
  await continueBtn.click()

  // Step 3: Organisational assignment & hierarchy
  const departmentsGroup = page.getByRole('group', { name: /Departments/ })
  await expect(departmentsGroup).toBeVisible()
  // Independent unit visible initially; department-bound units hidden until department selected
  await expect(page.getByText('Shared Services HQ')).toBeVisible()
  await expect(page.getByText('Nairobi Branch')).toHaveCount(0)

  await departmentsGroup.getByLabel(/Operations Department/).check()
  await expect(page.getByText('Nairobi Branch')).toBeVisible()
  await page.getByLabel(/Nairobi Branch/).check()
  await continueBtn.click()

  // Step 4: Role assignment
  await expect(page.getByLabel(/Branch Supervisor/)).toBeEnabled()
  await page.getByLabel(/Department Approver/).check()
  await page.getByLabel(/Branch Supervisor/).check()

  // Navigate backwards to Step 1 via step tracker, verify entered value preserved, then return to Step 4 via tracker
  await tracker.getByRole('button', { name: /Personal details/ }).click()
  await expect(page.getByLabel('First name')).toHaveValue('Grace')
  await tracker.getByRole('button', { name: /Role assignment/ }).click()
  await expect(page.getByLabel(/Department Approver/)).toBeChecked()

  // Navigate back to Step 3 and uncheck Operations Department -> prunes Nairobi Branch & dependent/dept roles
  await tracker.getByRole('button', { name: /Organisational assignment/ }).click()
  await departmentsGroup.getByLabel(/Operations Department/).uncheck()
  await expect(page.getByText('Nairobi Branch')).toHaveCount(0)
  await departmentsGroup.getByLabel(/Finance Department/).check()
  await page.getByLabel(/Treasury Desk/).check()
  await continueBtn.click()

  // On Step 4, re-check Department Approver (Treasury Desk wasn't checked before, Branch Supervisor was pruned)
  await expect(page.getByLabel(/Branch Supervisor/)).not.toBeChecked()
  await page.getByLabel(/Department Approver/).check()
  await continueBtn.click()

  // Step 5: Module access
  await expect(page.getByRole('heading', { name: 'Available modules' })).toBeVisible()
  await continueBtn.click()

  // Step 6: Review & create
  const createBtn = page.getByRole('button', { name: 'Create User', exact: true })
  await expect(createBtn).toBeVisible()
  await expect(createBtn.locator('svg')).toHaveCount(0)

  await createBtn.click()
  await expect(page.getByText('Confirm the user details and access assignments before creating the user.')).toBeVisible()
  expect(createdPayloads).toHaveLength(0)

  await page.getByRole('checkbox').check()
  await createBtn.click()

  await expect(page.getByRole('heading', { level: 1, name: 'User created' })).toBeVisible()
  expect(createdPayloads).toHaveLength(1)
  expect(createdPayloads[0]).toMatchObject({
    firstName: 'Grace',
    lastName: 'Wanjiku',
    email: 'grace.wanjiku@example.test',
    phoneNumber: '+254712345678',
    username: 'grace.wanjiku',
    onboardingMethod: 'EMAIL_INVITATION',
    departmentIds: ['dept-fin'],
    businessUnitIds: ['bu-fin'],
    roleIds: ['role-dept'],
  })

  // Mobile layout check on wizard
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Create Another User', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Create user' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test('Create User wizard surfaces real backend errors without simulating success', async ({ page }) => {
  await workspaceSession(page)
  await mockAccessApis(page, { failCreate: true })

  await page.goto(`${workspacePath}/access/users/add`)
  await page.getByLabel('First name').fill('Grace')
  await page.getByLabel('Last name').fill('Wanjiku')
  await page.getByLabel('Email address').fill('grace.wanjiku@example.test')
  await page.getByLabel('Phone number').fill('+254712345678')
  await page.getByRole('button', { name: 'Continue', exact: true }).click()

  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.getByLabel(/Finance Department/).check()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()

  await page.getByLabel(/Workspace Viewer/).check()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()

  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Create User', exact: true }).click()

  await expect(page.getByRole('alert')).toContainText('A user with this email already exists in the organisation.')
  await expect(page.getByRole('heading', { level: 1, name: 'Create user' })).toBeVisible()
})

test('Access wizards share one unified StoxaWizard container, dynamic green ticks, text-only buttons, and mobile responsiveness', async ({ page }) => {
  await workspaceSession(page)
  await mockAccessApis(page)

  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(`${workspacePath}/access/departments/new`)

  const wizardContainer = page.locator('.stoxa-wizard-container')
  await expect(wizardContainer).toBeVisible()
  const tracker = wizardContainer.locator('nav.stoxa-stepper')
  await expect(tracker).toBeVisible()
  const desktopItems = tracker.locator('.stoxa-stepper-list > li')

  // Step 1 starts active, not completed
  const step1 = desktopItems.nth(0)
  const step2 = desktopItems.nth(1)
  await expect(step1).toHaveAttribute('data-state', 'current')
  await expect(step2).toHaveAttribute('data-state', 'upcoming')

  const nextBtn = wizardContainer.getByRole('button', { name: 'Next Step', exact: true })
  await expect(nextBtn.locator('svg')).toHaveCount(0)

  // Validation failure keeps Step 1 uncompleted
  await nextBtn.click()
  await expect(step1).toHaveAttribute('data-state', 'current')
  await expect(page.getByText('Department name and code are required.')).toBeVisible()

  await page.getByPlaceholder('e.g. Sales Operations').fill('Procurement')
  await page.getByPlaceholder('e.g. SALES_OPS').fill('PROC')
  await nextBtn.click()

  // Step 1 now completed with green tick; Back button inside same container navigates back preserving green state
  await expect(step1).toHaveAttribute('data-state', 'complete')
  await expect(step1.locator('.stoxa-stepper-circle svg')).toHaveCount(1)
  await expect(step2).toHaveAttribute('data-state', 'current')

  const backBtn = wizardContainer.getByRole('button', { name: 'Back', exact: true })
  await expect(backBtn).toBeVisible()
  await expect(backBtn.locator('svg')).toHaveCount(0)
  await backBtn.click()

  await expect(step1).toHaveAttribute('data-complete', 'true')
  await expect(page.getByPlaceholder('e.g. Sales Operations')).toHaveValue('Procurement')

  // Mobile responsive check without overflow
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(wizardContainer).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test('Configurable application menu layouts persist per menu and per user, respect permissions, and render Grid/List views', async ({ page }) => {
  await workspaceSession(page, { email: 'layout.user@example.test' })
  await mockAccessApis(page)

  // Navigate from Settings -> Application menu layouts
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(`${workspacePath}/settings`)
  const layoutsShortcut = page.getByRole('link', { name: /Application menu layouts/ })
  await expect(layoutsShortcut).toBeVisible()
  await layoutsShortcut.click()
  await expect(page).toHaveURL(`${workspacePath}/preferences#application-layouts`)

  // All 4 menus visible when user has Access permission
  const section = page.locator('#application-layouts')
  await expect(section.getByText('Home applications', { exact: true })).toBeVisible()
  await expect(section.getByText('Pinned applications', { exact: true })).toBeVisible()
  await expect(section.getByText('Apps catalogue', { exact: true })).toBeVisible()
  await expect(section.getByText('Access applications', { exact: true })).toBeVisible()

  // Configure independent preferences: Home = List View, Access = List View, Catalogue = List View, Pinned stays Grid View
  await section.getByRole('button', { name: 'Home applications: List View' }).click()
  await section.getByRole('button', { name: 'Apps catalogue: List View' }).click()
  await section.getByRole('button', { name: 'Access applications: List View' }).click()
  await section.getByRole('button', { name: 'Save layouts', exact: true }).click()
  await expect(section.getByText('Application menu layout preferences saved.')).toBeVisible()

  // Desktop Home launcher reflects Home = list
  await page.goto(workspacePath)
  await expect(page.locator('[data-menu-id="homeLauncher"]')).toHaveAttribute('data-layout', 'list')

  // Apps catalogue reflects List View independently
  await page.goto(`${workspacePath}/apps`)
  await expect(page.locator('[data-menu-id="appsCatalogue"]')).toHaveAttribute('data-layout', 'list')

  // Access Home reflects List View independently across reload
  await page.goto(`${workspacePath}/access`)
  await expect(page.locator('[data-menu-id="accessApplications"]').first()).toHaveAttribute('data-layout', 'list')
  await page.reload()
  await expect(page.locator('[data-menu-id="accessApplications"]').first()).toHaveAttribute('data-layout', 'list')

  // Mobile check on Access List View and Preferences without overflow
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('[data-menu-id="accessApplications"]').first()).toHaveAttribute('data-layout', 'list')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)

  // Restore defaults
  await page.goto(`${workspacePath}/preferences`)
  await page.getByRole('button', { name: 'Restore default layouts', exact: true }).click()
  await expect(page.getByText('Default application menu layouts restored.')).toBeVisible()
  await page.goto(`${workspacePath}/access`)
  await expect(page.locator('[data-menu-id="accessApplications"]').first()).toHaveAttribute('data-layout', 'grid')
})

test('Application menu layout settings scope preferences per user and hide Access menu when unpermitted', async ({ page }) => {
  await workspaceSession(page)
  let currentEmail = 'user.one@example.test'
  let currentAccess = undefined

  await page.route('**/api/auth/organisation/session', async route => {
    return route.fulfill({
      json: {
        account: { email: currentEmail, username: currentEmail.split('@')[0], firstName: 'User' },
        csrfToken: 'test-csrf',
        emailVerified: true,
        accountStatus: 'ACTIVE',
        organisationId,
        organisationName: 'Test organisation',
        sessionKind: 'AUTHENTICATED',
        sessionExpiresAt: new Date(Date.now() + 1800000).toISOString(),
      },
    })
  })
  await page.route(`**/api/organisations/${organisationId}/workspace`, async route => {
    await route.fulfill({
      json: {
        organisation: { id: organisationId, name: 'Test organisation' },
        subscription: { planName: 'Starter', status: 'ACTIVE', billingCycle: 'MONTHLY', includedUsers: 5, moduleCodes: ['POINT_OF_SALE', 'INVENTORY', 'SALES'] },
        ...(currentAccess ? { access: currentAccess } : {}),
      },
    })
  })

  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(`${workspacePath}/preferences`)
  await page.getByRole('button', { name: 'Home applications: List View' }).click()
  await page.getByRole('button', { name: 'Save layouts', exact: true }).click()
  await expect(page.locator('#application-layouts').getByText('Application menu layout preferences saved.')).toBeVisible()

  // Different user does NOT inherit user one's layout preference, and without Access permission does not see Access menu option
  currentEmail = 'user.two@example.test'
  currentAccess = { applicationIds: ['dashboard'], resources: { spaces: false } }
  await page.reload()
  await expect(page.locator('#application-layouts').getByText('Access applications')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Home applications: Grid View' })).toHaveAttribute('aria-pressed', 'true')
})
