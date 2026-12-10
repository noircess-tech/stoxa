import { expect, test } from '@playwright/test'
import { Buffer } from 'node:buffer'
import { subscription, workspaceEndpoint, workspacePath, workspaceSession } from './fixtures.js'

test.use({ viewport: { width: 1160, height: 900 } })

test('organisation desktop sidebar, permissions, launcher pins and mobile viewport round-trip', async ({ page }) => {
  await workspaceSession(page)
  await page.route('**' + workspaceEndpoint, route => route.fulfill({ json: {
    organisation: { id: 'test-organisation', name: 'Test organisation' }, subscription,
    access: { applicationIds: ['inventory', 'sales'], resources: { spaces: true, work: false }, departmentName: 'Operations' },
  } }))
  await page.goto(workspacePath)
  const shell = page.locator('.workspace-shell')
  const sidebar = page.getByRole('navigation', { name: 'Workspace navigation' })
  const header = page.getByRole('banner')
  const apps = page.getByRole('region', { name: 'Applications', exact: true })
  const pinned = page.getByRole('region', { name: 'Pinned applications' })
  await expect(shell).toHaveCSS('background-color', 'rgb(8, 8, 8)')
  await expect(shell).toHaveCSS('font-family', /Inter/)
  await expect(sidebar.getByRole('link', { name: 'Space' })).toBeVisible()
  await expect(sidebar.getByRole('link', { name: 'Work' })).toHaveCount(0)
  await expect(sidebar.getByRole('link', { name: 'Open Inventory' })).toHaveCount(0)
  await expect(apps.getByRole('link', { name: 'Open Inventory' })).toBeVisible()
  await expect(apps.getByRole('link', { name: 'Open Finance' })).toHaveCount(0)
  await expect(apps.getByRole('link', { name: /Point of Sale/ })).toHaveCount(0)
  await expect(apps.getByRole('link', { name: 'Open Inventory' }).locator('.desktop-app-icon')).toHaveCSS('width', '64px')
  await expect(pinned).toHaveCount(0)
  await apps.getByRole('button', { name: 'Pin Inventory', exact: true }).click()
  await apps.getByRole('button', { name: 'Pin Sales', exact: true }).click()
  await pinned.getByRole('button', { name: 'Unpin Sales' }).press('Alt+ArrowLeft')
  await expect(pinned.getByRole('link').first()).toHaveAccessibleName('Open Sales')
  await pinned.getByRole('listitem').first().dragTo(pinned.getByRole('listitem').last())
  await expect(pinned.getByRole('link').first()).toHaveAccessibleName('Open Inventory')
  const expandedColumns = await apps.getByRole('list').evaluate(node => getComputedStyle(node).gridTemplateColumns)
  await expect(page.locator('.desktop-sidebar')).toHaveCSS('width', '244px')
  await expect.poll(async () => (await header.boundingBox()).x).toBe(244)
  await expect.poll(async () => (await header.boundingBox()).height).toBe(64)
  await sidebar.getByRole('button', { name: 'Collapse sidebar' }).click()
  await expect(page.locator('.desktop-sidebar')).toHaveCSS('width', '72px')
  await expect.poll(async () => (await header.boundingBox()).x).toBe(72)
  expect(await apps.getByRole('list').evaluate(node => getComputedStyle(node).gridTemplateColumns)).not.toBe(expandedColumns)
  await page.keyboard.press('Tab')
  await expect(sidebar.getByRole('link', { name: 'Home' })).toBeFocused()
  await expect(sidebar.getByRole('link', { name: 'Home' }).locator('.desktop-sidebar-tooltip')).toBeVisible()
  await page.reload()
  await expect(page.locator('.desktop-sidebar')).toHaveCSS('width', '72px')
  await expect(pinned.getByRole('link')).toHaveCount(2)
  await pinned.getByRole('button', { name: 'Unpin Inventory' }).click()
  await pinned.getByRole('button', { name: 'Unpin Sales' }).click()
  await expect(pinned).toHaveCount(0)

  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('.desktop-sidebar')).toHaveCount(0)
  await expect(sidebar.getByRole('link')).toHaveCount(4)
  await expect(page.locator('.workspace-dock')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Pinned apps' })).toBeVisible()
  await sidebar.getByRole('link', { name: 'Account' }).click()
  await expect(page.getByRole('tablist')).toHaveCount(0)
  expect(await page.locator('html').evaluate(node => node.scrollWidth)).toBe(390)
  await page.setViewportSize({ width: 1160, height: 900 })
  await expect(page.locator('.workspace-dock')).toHaveCount(0)
  await expect(page.locator('.desktop-sidebar')).toHaveCSS('width', '72px')
  await expect(page.getByRole('heading', { name: 'Account', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: /Account information/ })).toBeVisible()
})

test('organisation account reads memberships, updates profile, manages sessions and signs out', async ({ page }) => {
  const api = await workspaceSession(page)
  const secondPath = '/organisations/second-org/dashboard'
  const owner = { publicId: 'ACC-00000042', email: 'owner@example.test', username: 'test.owner',
    firstName: 'Test', lastName: 'Owner', phoneNumber: '+254712345678' }
  await page.route('**/api/auth/organisation/session', route => api.signedOut ? route.fulfill({ status: 401 })
    : route.fulfill({ json: { account: owner, csrfToken: 'test-csrf', emailVerified: true, accountStatus: 'ACTIVE',
      sessionKind: 'AUTHENTICATED', organisationId: 'test-organisation', role: 'OWNER' } }))
  await page.route('**/api/auth/organisation/memberships', route => route.fulfill({ json: { memberships: [
    { publicId: 'MBR-000002', role: 'OWNER', status: 'ACTIVE', workspaceAvailable: true,
      organisation: { id: 'test-organisation', name: 'Test organisation' } },
    { publicId: 'MBR-000003', role: 'STAFF', status: 'ACTIVE', workspaceAvailable: true,
      organisation: { id: 'second-org', name: 'Second organisation' } },
    { publicId: 'MBR-000004', role: 'VIEWER', status: 'PENDING', workspaceAvailable: false,
      organisation: { id: 'pending-org', name: 'Pending organisation' } },
  ] } }))
  await page.route('**/api/organisations/second-org/onboarding', route => route.fulfill({ json: { nextStep: 'COMPLETE' } }))
  await page.route('**/api/organisations/second-org/workspace', route => route.fulfill({ json: {
    organisation: { id: 'second-org', name: 'Second organisation' }, subscription,
  } }))
  await page.route('**/api/auth/organisation/profile', async route => {
    expect(route.request().headers()['x-csrf-token']).toBe('test-csrf')
    const values = route.request().postDataJSON()
    if (values.username === 'taken.user') return route.fulfill({ status: 409, json: { code: 'USERNAME_ALREADY_REGISTERED' } })
    Object.assign(owner, values)
    return route.fulfill({ json: { account: owner } })
  })
  const portrait = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR9sAAAAASUVORK5CYII=', 'base64')
  let photoRevision = 0
  await page.route(url => url.pathname === '/api/auth/organisation/profile-photo', route => {
    if (route.request().method() === 'GET') return route.fulfill({ contentType: 'image/png', body: portrait })
    expect(route.request().headers()['x-csrf-token']).toBe('test-csrf')
    owner.profilePhotoUrl = '/api/auth/organisation/profile-photo?v=' + (++photoRevision)
    return route.fulfill({ json: { account: owner } })
  })
  await page.route('**/api/auth/organisation/profile-photo/remove', route => {
    expect(route.request().headers()['x-csrf-token']).toBe('test-csrf')
    owner.profilePhotoUrl = null
    return route.fulfill({ json: { account: owner } })
  })
  let revoked = false
  await page.route('**/api/auth/organisation/sessions', route => route.fulfill({ json: {
    sessions: [{ id: 'current-session', current: true, deviceName: 'This browser' },
      { id: 'other-session', current: false, deviceName: 'Other browser' }],
  } }))
  await page.route('**/api/auth/organisation/sessions/other-session/revoke', route => {
    expect(route.request().headers()['x-csrf-token']).toBe('test-csrf')
    revoked = true
    return route.fulfill({ status: 204 })
  })
  await page.route('**/api/auth/organisation/logout', route => {
    expect(route.request().headers()['x-csrf-token']).toBe('test-csrf')
    api.signedOut = true
    return route.fulfill({ status: 204 })
  })

  await page.goto(workspacePath + '/account')
  await expect(page.getByText('@test.owner', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: /Account information/ }).click()
  await expect(page.getByText('ACC-00000042', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Email address owner@example.test/ })).toBeVisible()
  await page.getByRole('link', { name: 'Back to Account' }).click()
  await page.getByRole('button', { name: 'Edit profile' }).click()
  await page.getByRole('button', { name: /Username @test.owner/ }).click()
  const edit = page.locator('#admin-profile-editor')
  await expect(edit).toBeVisible()
  await expect(page).toHaveURL(workspacePath + '/account/profile/username')
  await edit.getByLabel('Username').fill('taken.user')
  await edit.getByRole('button', { name: 'Save changes' }).click()
  await expect(edit.getByRole('alert')).toContainText('already taken')
  await edit.getByLabel('Username').fill('new.owner')
  await edit.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('button', { name: /Username @new.owner/ })).toBeVisible()
  const photoDialog = page.locator('#admin-profile-editor')
  for (let revision = 1; revision <= 2; revision++) {
    await page.getByRole('button', { name: /Profile picture/ }).click()
    await photoDialog.getByLabel('Choose a profile picture').setInputFiles({ name: 'portrait.png', mimeType: 'image/png', buffer: portrait })
    await expect(photoDialog.getByRole('img', { name: 'Cropped profile picture preview' })).toBeVisible()
    await photoDialog.getByRole('button', { name: 'Save picture' }).click()
    await expect(page.getByRole('button', { name: /Profile picture Picture added/ })).toBeVisible()
    await expect.poll(() => photoRevision).toBe(revision)
    await page.getByRole('link', { name: 'Back to Account' }).click()
    const avatar = page.getByRole('region', { name: 'Profile', exact: true }).getByRole('img')
    await expect(avatar).toHaveAttribute('src', new RegExp('v=' + revision + '$'))
    await expect.poll(() => avatar.evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
    await page.getByRole('button', { name: 'Edit profile' }).click()
  }
  await page.reload()
  await expect(page.getByRole('button', { name: /Profile picture Picture added/ })).toBeVisible()
  await page.getByRole('link', { name: 'Back to Account' }).click()
  await expect(page.getByRole('region', { name: 'Profile', exact: true }).getByRole('img')).toHaveAttribute('src', /v=2$/)
  await page.getByRole('button', { name: 'Edit profile' }).click()
  await page.getByRole('button', { name: /Profile picture/ }).click()
  await photoDialog.getByRole('button', { name: 'Remove current photo' }).click()
  await expect(photoDialog).toContainText('Remove your current profile picture?')
  await photoDialog.getByRole('button', { name: 'Remove current photo' }).click()
  await expect(page.getByRole('button', { name: /Profile picture Add a picture/ })).toBeVisible()
  await page.getByRole('link', { name: 'Back to Account' }).click()
  await expect(page.getByRole('region', { name: 'Profile', exact: true }).getByRole('img')).toHaveCount(0)
  await page.getByRole('button', { name: 'View organisation membership details' }).click()
  await expect(page.locator('#organisation-membership-detail')).toContainText('Pending organisation')
  const banner = page.getByRole('banner')
  await banner.getByLabel('Switch organisation · Test organisation').click()
  await expect(banner.getByRole('link', { name: 'Pending organisation' })).toHaveCount(0)
  await banner.getByRole('link', { name: 'Second organisation' }).click()
  await expect(page).toHaveURL(secondPath)
  await expect(banner.getByText('Second organisation')).toBeVisible()
  await page.goto(workspacePath + '/account/security')
  await page.getByRole('link', { name: 'Active sessions' }).click()
  await expect(page.getByText('Current session', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /End session/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'End session' }).click()
  await expect.poll(() => revoked).toBe(true)
  await page.goto(workspacePath + '/account')
  await page.locator('main').getByRole('button', { name: 'Sign out', exact: true }).click()
  const confirmation = page.getByRole('dialog', { name: 'Sign out of STOXA?' })
  await confirmation.getByRole('button', { name: 'Cancel' }).click()
  expect(api.signedOut).toBe(false)
  await page.locator('main').getByRole('button', { name: 'Sign out', exact: true }).click()
  await confirmation.getByRole('button', { name: 'Sign out', exact: true }).click()
  await expect(page).toHaveURL('/auth/login')
  expect(api.signedOut).toBe(true)
})

test('admin desktop uses scoped applications, verified role, profile photo, preferences and sign-out', async ({ page }) => {
  const profile = { adminId: 'ADM-000042', email: 'admin@example.test', username: 'amani.admin',
    firstName: 'Amani', lastName: 'Mwangi', phoneNumber: '+254700000042', jobTitle: 'Operations',
    status: 'ACTIVE', profilePhotoUrl: null }
  await page.route('**/api/auth/platform/session', route => route.fulfill({ json: {
    admin: { ...profile, role: 'FINANCE_ADMIN', permissions: ['PM-03', 'PM-13'] },
    csrfToken: 'admin-csrf', sessionExpiresAt: '2027-01-01T00:00:00.000Z',
  } }))
  await page.route('**/api/platform/account', route => route.fulfill({ json: { account: profile } }))
  const picture = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL8NwAAAABJRU5ErkJggg==', 'base64')
  await page.route(url => url.pathname === '/api/platform/account/profile-photo', route => {
    if (route.request().method() === 'GET') return route.fulfill({ contentType: 'image/png', body: picture })
    expect(route.request().headers()['x-csrf-token']).toBe('admin-csrf')
    profile.profilePhotoUrl = '/api/platform/account/profile-photo'
    return route.fulfill({ json: { account: profile } })
  })
  await page.route('**/api/platform/account/profile-photo/remove', route => {
    expect(route.request().headers()['x-csrf-token']).toBe('admin-csrf')
    profile.profilePhotoUrl = null
    return route.fulfill({ json: { account: profile } })
  })
  await page.route('**/api/auth/platform/logout', route => {
    expect(route.request().headers()['x-csrf-token']).toBe('admin-csrf')
    return route.fulfill({ status: 204 })
  })
  await page.goto('/admin')
  const nav = page.getByRole('navigation', { name: 'Admin navigation' })
  const banner = page.getByRole('banner')
  const apps = page.getByRole('region', { name: 'Applications', exact: true })
  await expect(banner.locator('.desktop-admin-badge')).toHaveText('Admin')
  await expect(banner).not.toContainText('Billing Admin')
  await expect(apps).toContainText('Subscription')
  await expect(apps).not.toContainText('Tenant')
  await expect(nav.getByRole('link', { name: 'Space' })).toHaveCount(0)
  await nav.getByRole('button', { name: 'Search' }).click()
  await expect(page.getByRole('dialog', { name: 'Search' })).toContainText('Subscription')
  await page.keyboard.press('Escape')
  await apps.getByRole('button', { name: 'Pin Account' }).click()
  await page.reload()
  await expect(page.getByRole('region', { name: 'Pinned applications' })).toBeVisible()
  await nav.getByRole('link', { name: 'Account', exact: true }).click()
  await page.getByRole('button', { name: 'View administrator access details' }).click()
  await expect(page.getByText('Finance Admin', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Back to Account' }).click()
  await expect(page.getByRole('link', { name: 'Manage administrators' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Edit profile' }).click()
  await page.getByRole('button', { name: /Profile picture/ }).click()
  const photoDialog = page.locator('#admin-profile-editor')
  await photoDialog.getByLabel('Choose a profile picture').setInputFiles({ name: 'portrait.png', mimeType: 'image/png', buffer: picture })
  await expect(photoDialog.getByRole('img', { name: 'Cropped profile picture preview' })).toBeVisible()
  await photoDialog.getByRole('button', { name: 'Save picture' }).click()
  await expect(page.getByRole('button', { name: /Profile picture Picture added/ })).toBeVisible()
  await page.getByRole('button', { name: 'Back to Account' }).click()
  await expect(page.getByRole('region', { name: 'Profile', exact: true }).getByRole('img')).toBeVisible()
  await page.getByRole('button', { name: 'Edit profile' }).click()
  await page.getByRole('button', { name: /Profile picture/ }).click()
  await photoDialog.getByRole('button', { name: 'Remove current photo' }).click()
  await expect(photoDialog).toContainText('Remove your current profile picture?')
  await photoDialog.getByRole('button', { name: 'Remove current photo' }).click()
  await expect(page.getByRole('button', { name: /Profile picture Add a picture/ })).toBeVisible()
  await page.getByRole('button', { name: 'Back to Account' }).click()
  await expect(page.getByRole('region', { name: 'Profile', exact: true }).getByRole('img')).toHaveCount(0)

  await nav.getByRole('link', { name: 'Appearance' }).click()
  await expect(nav.getByRole('link', { name: 'Appearance' })).toHaveAttribute('aria-current', 'page')
  await expect(nav.getByRole('link', { name: 'Account' })).not.toHaveAttribute('aria-current', 'page')
  await page.getByRole('switch', { name: 'Dark mode' }).click()
  await page.getByRole('switch', { name: 'Raised Glass Surfaces' }).click()
  await page.getByRole('switch', { name: 'Interface animations' }).click()
  await page.getByRole('switch', { name: 'Expanded sidebar' }).click()
  await page.getByLabel('Display language').selectOption('sw')
  await page.reload()
  const shell = page.locator('.workspace-shell')
  await expect(shell).toHaveAttribute('data-theme', 'light')
  await expect(shell).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(shell).toHaveAttribute('data-surface', 'flat')
  await expect(banner.locator('.desktop-admin-badge')).toHaveText('Admin')
  await expect(shell).toHaveAttribute('data-reduced-motion', 'true')
  await expect(nav.getByRole('link', { name: 'Akaunti' })).toBeVisible()
  await expect(page.locator('.desktop-sidebar')).toHaveCSS('width', '72px')
  await page.getByLabel('Lugha ya kuonyesha').selectOption('en')
  await page.getByLabel('Account actions').click()
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  const confirmation = page.getByRole('dialog', { name: 'Sign out of STOXA?' })
  await confirmation.getByRole('button', { name: 'Sign out', exact: true }).click()
  await expect(page).toHaveURL('/admin/login')
})
