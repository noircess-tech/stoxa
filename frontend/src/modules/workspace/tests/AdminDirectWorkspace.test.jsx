import { expect, test } from '@playwright/test'
import {
  subscription as customerSubscription,
  workspacePath as customerWorkspacePath,
  workspaceSession,
} from './fixtures.js'

const SANDBOX_ORG_ID = 'sandbox-org-id'

const SANDBOX_MODULE_CODES = [
  'PROCUREMENT',
  'INVENTORY',
  'FINANCE',
  'SRM',
  'PRODUCT',
  'WAREHOUSE',
  'SALES',
  'CRM',
  'POINT_OF_SALE',
  'LOGISTICS',
  'HUMAN_RESOURCES',
  'PROJECT',
]

const SANDBOX_APPLICATION_IDS = [
  'account',
  'organisation',
  'access',
  'security',
  'settings',
  'procurement',
  'inventory',
  'finance',
  'srm',
  'product',
  'warehouse',
  'sales',
  'crm',
  'point-of-sale',
  'logistics',
  'human-resources',
  'project',
  'flow',
  'insight',
  'spaces',
]

const SANDBOX_APPLICATION_NAMES = [
  'Access',
  'Security',
  'Procurement',
  'Inventory',
  'Finance',
  'SRM',
  'Product',
  'Warehouse',
  'Sales',
  'CRM',
  'Point of Sale',
  'Logistics',
  'Human Resources',
  'Project',
  'Flow',
  'Insights',
  'Spaces',
]

function buildSandboxAuthPayload({
  role = 'SUPER_ADMIN',
  csrfToken = 'admin-preview-csrf',
} = {}) {
  return {
    authenticated: true,
    accessMode: 'ADMIN_PREVIEW',
    onboardingRequired: false,
    organisationRequired: false,
    subscriptionRequired: false,
    redirectTo: '/workspace',

    account: {
      publicId: 'ACC-ADMIN0001',
      email: 'superadmin@stoxa.internal',
      username: 'amani.super',
      firstName: 'Amani',
      lastName: 'Mwangi',
      phoneNumber: '+254700000111',
    },

    administrator: {
      adminId: 'ADM-000001',
      role,
      permissions: [
        'ORGANISATION_WORKSPACE_BYPASS',
      ],
    },

    organisation: {
      id: SANDBOX_ORG_ID,
      publicId: 'ORG-SANDBOX1',
      tenantId: 'TNT-SANDBOX1',
      name: 'STOXA Sandbox',
      type: 'INTERNAL',
      environment: 'SANDBOX',
      isInternal: true,
      billingExempt: true,
      subscriptionExempt: true,
    },

    entitlements: {
      moduleCodes: SANDBOX_MODULE_CODES,
      applicationIds: SANDBOX_APPLICATION_IDS,
      billingExempt: true,
      subscriptionExempt: true,
    },

    organisationId: SANDBOX_ORG_ID,
    organisationPublicId: 'ORG-SANDBOX1',
    tenantId: 'TNT-SANDBOX1',
    organisationName: 'STOXA Sandbox',

    accountStatus: 'ACTIVE',
    emailVerified: true,
    sessionKind: 'AUTHENTICATED',

    csrfToken,

    sessionExpiresAt: new Date(
      Date.now() + 1800_000
    ).toISOString(),
  }
}

function buildSandboxWorkspacePayload(
  role = 'SUPER_ADMIN'
) {
  return {
    accessMode: 'ADMIN_PREVIEW',

    organisation: {
      id: SANDBOX_ORG_ID,
      publicId: 'ORG-SANDBOX1',
      tenantId: 'TNT-SANDBOX1',
      name: 'STOXA Sandbox',
      type: 'INTERNAL',
      environment: 'SANDBOX',
      isInternal: true,
      billingExempt: true,
      subscriptionExempt: true,
    },

    administrator: {
      adminId: 'ADM-000001',
      role,
      permissions: [
        'ORGANISATION_WORKSPACE_BYPASS',
      ],
    },

    entitlements: {
      moduleCodes: SANDBOX_MODULE_CODES,
      applicationIds: SANDBOX_APPLICATION_IDS,
      billingExempt: true,
      subscriptionExempt: true,
    },

    access: {
      mode: 'ADMIN_PREVIEW',
      revision: 'sandbox',
      roleName: 'Super Admin',

      applicationIds: SANDBOX_APPLICATION_IDS,
      moduleCodes: SANDBOX_MODULE_CODES,

      permissions: [
        'ORGANISATION_WORKSPACE_BYPASS',
      ],

      resources: {
        work: true,
        spaces: true,
      },
    },

    subscription: {
      planName: 'Internal Sandbox',
      arrangement: 'INTERNAL_SANDBOX',
      status: 'EXEMPT',
      billingCycle: null,
      accessGranted: true,
      billingExempt: true,
      subscriptionExempt: true,
      paymentExempt: true,
      billingManagement: false,
      includedUsers: null,
      moduleCodes: SANDBOX_MODULE_CODES,
      capacity: null,
      actions: [],
      notices: [],
      billingHistory: [],
    },

    onboarding: {
      required: false,
      bypassed: true,
      nextStep: null,
    },
  }
}

/**
 * Mock administrator authentication and workspace APIs.
 */
async function mockAdminPreviewSession(
  page,
  {
    signedIn = false,
    role = 'SUPER_ADMIN',
  } = {}
) {
  const state = {
    signedIn,
    signedOut: false,
    onboardingReads: 0,
  }

  // Restore authenticated administrator session.
  await page.route(
    '**/api/auth/organisation/session',
    route => {
      if (!state.signedIn || state.signedOut) {
        return route.fulfill({
          status: 401,
          json: {
            code: 'UNAUTHENTICATED',
          },
        })
      }

      return route.fulfill({
        json: buildSandboxAuthPayload({ role }),
      })
    }
  )

  // Administrator sign-in.
  await page.route(
    '**/api/auth/organisation/login',
    route => {
      const { username, password, signInAsAdmin } = route.request().postDataJSON()
      if (username !== 'amani.super' || password !== 'Stoxa-Admin-Pass-94!') {
        return route.fulfill({ status: 401, json: { code: 'INVALID_CREDENTIALS' } })
      }
      if (!signInAsAdmin) {
        return route.fulfill({ status: 409, json: { code: 'ADMIN_CONFIRMATION_REQUIRED' } })
      }
      state.signedIn = true
      state.signedOut = false

      return route.fulfill({
        json: buildSandboxAuthPayload({ role }),
      })
    }
  )

  // Administrator sign-out.
  await page.route(
    '**/api/auth/organisation/logout',
    route => {
      state.signedIn = false
      state.signedOut = true

      return route.fulfill({
        status: 204,
      })
    }
  )

  // Account memberships.
  await page.route(
    '**/api/auth/organisation/memberships',
    route => {
      if (!state.signedIn || state.signedOut) {
        return route.fulfill({
          status: 401,
          json: {
            code: 'UNAUTHENTICATED',
          },
        })
      }

      return route.fulfill({
        json: {
          memberships: [],
        },
      })
    }
  )

  // Onboarding bypass.
  await page.route(
    `**/api/organisations/${SANDBOX_ORG_ID}/onboarding`,
    route => {
      state.onboardingReads += 1

      return route.fulfill({
        json: {
          nextStep: 'COMPLETE',
          accessMode: 'ADMIN_PREVIEW',
          bypass: true,
          payment: null,
        },
      })
    }
  )

  // Internal sandbox workspace.
  await page.route(
    `**/api/organisations/${SANDBOX_ORG_ID}/workspace`,
    route => route.fulfill({
      json: buildSandboxWorkspacePayload(role),
    })
  )

  // Workspace resources.
  await page.route(
    `**/api/organisations/${SANDBOX_ORG_ID}/workspace/*`,
    route => route.fulfill({
      json: {
        items: [],
      },
    })
  )

  return state
}

/**
 * TEST 1
 *
 * Administrator sign-in, direct workspace access,
 * desktop administrator badge and application access.
 */
test(
  'retains standard login UI, redirects authorised Superadmin directly to /workspace, shows Admin badge and sandbox modules without billing prompts',
  async ({ page }) => {
    await page.setViewportSize({
      width: 1440,
      height: 900,
    })

    const state = await mockAdminPreviewSession(
      page,
      {
        signedIn: false,
      }
    )

    await page.goto('/auth/login')

    // No separate administrator login button.
    await expect(
      page.getByRole('button', {
        name: /admin/i,
      })
    ).toHaveCount(0)

    // Explicit administrator login option.
    const adminCheckbox = page.getByRole(
      'checkbox',
      {
        name: 'Sign in as administrator',
      }
    )

    await expect(adminCheckbox).toHaveCount(0)

    // Enter administrator credentials.
    await page
      .getByLabel('Username or email')
      .fill('amani.super')

    await page
      .getByLabel('Password', {
        exact: true,
      })
      .fill('Stoxa-Admin-Pass-94!')

    await expect(adminCheckbox).toHaveCount(0)
    await page.getByRole('button', { name: 'Sign In', exact: true }).click()
    await expect(adminCheckbox).toBeVisible()
    await expect(adminCheckbox).not.toBeChecked()
    expect(state.signedIn).toBe(false)
    await expect(page.getByLabel('Confirm password', { exact: true })).toHaveValue('')
    await page.getByLabel('Confirm password', { exact: true }).fill('Stoxa-Admin-Pass-94!')
    await adminCheckbox.check()
    await expect(adminCheckbox).toBeChecked()

    // Confirm that the administrator login flag
    // reaches the organisation authentication API.
    const loginRequest = page.waitForRequest(
      request =>
        request.url().endsWith(
          '/api/auth/organisation/login'
        ) &&
        request.method() === 'POST'
    )

    await page.getByRole('button', {
      name: 'Continue',
      exact: true,
    }).click()

    expect(
      (await loginRequest).postDataJSON()
    ).toMatchObject({
      username: 'amani.super',
      signInAsAdmin: true,
    })

    // Administrator enters the workspace directly.
    await expect(page).toHaveURL(
      /\/workspace$/
    )

    // Desktop header displays a text-based badge.
    const banner = page.getByRole('banner')

    const adminBadge = banner.getByText(
      'Admin',
      {
        exact: true,
      }
    )

    await expect(adminBadge).toBeVisible()
    await expect(adminBadge).toHaveText('Admin')

    // Verify internal sandbox organisation.
    await expect(
      banner.getByRole('link', {
        name: 'STOXA Sandbox',
        exact: true,
      })
    ).toBeVisible()

    // Desktop application region.
    const appsRegion = page.getByRole(
      'region',
      {
        name: 'Applications',
        exact: true,
      }
    )

    await expect(appsRegion).toBeVisible()

    // All sandbox business applications are available.
    for (const name of SANDBOX_APPLICATION_NAMES) {
      await expect(
        appsRegion.getByRole('link', {
          name: `Open ${name}`,
          exact: true,
        })
      ).toBeVisible()
    }

    await appsRegion.getByRole('link', { name: 'Open Access', exact: true }).click()
    await expect(page).toHaveURL('/workspace/access')
    await expect(page.getByRole('heading', { name: 'Access overview' })).toBeVisible()

    await page.goto('/workspace/security/mfa/policy')
    await expect(page.getByRole('heading', { name: 'MFA policy' })).toBeVisible()
    await expect(page.getByText('This security feature will be available when it is enabled for your environment.')).toBeVisible()

    // Subscription management is not available
    // to sandbox administrators.
    await expect(
      appsRegion.getByRole('link', {
        name: 'Open Subscription',
        exact: true,
      })
    ).toHaveCount(0)

    // No onboarding API request was necessary.
    expect(state.onboardingReads).toBe(0)

    // Open Procurement from the desktop workspace.
    await appsRegion.getByRole('link', {
      name: 'Open Procurement',
      exact: true,
    }).click()

    await expect(page).toHaveURL(
      /\/workspace\/apps\/procurement$/
    )

    // Verify sandbox application entitlement.
    await expect(
      page.getByRole('heading', {
        name: 'Enabled in sandbox',
      })
    ).toBeVisible()

    // Administrator identity persists during navigation.
    await expect(adminBadge).toBeVisible()
  }
)

/**
 * TEST 2
 *
 * Mobile workspace, session restoration, onboarding
 * bypass, subscription restrictions, account and sign-out.
 */
test(
  'restores /workspace on reload, blocks onboarding route visits, supports Account & Sign out, and adapts on mobile without overflow',
  async ({ page }) => {
    const state = await mockAdminPreviewSession(
      page,
      {
        signedIn: true,
      }
    )

    await page.setViewportSize({
      width: 320,
      height: 720,
    })

    await page.goto('/workspace')

    await expect(page).toHaveURL(
      /\/workspace$/
    )

    const banner = page.getByRole('banner')

    // Mobile administrator badge is interactive.
    const adminBadge = banner.getByRole(
      'button',
      {
        name: 'Administrator: Super Admin',
      }
    )

    await expect(adminBadge).toBeVisible()

    await expect(
      page.getByText(/STOXA Sandbox/)
    ).toBeVisible()

    // Verify mobile responsiveness.
    await expect.poll(
      () => page.evaluate(
        () => document.documentElement.scrollWidth
      )
    ).toBeLessThanOrEqual(320)

    await expect(
      page.locator('aside')
    ).toHaveCount(0)

    // Reloading restores the administrator workspace.
    await page.reload()

    await expect(page).toHaveURL(
      /\/workspace$/
    )

    await expect(adminBadge).toBeVisible()

    await expect(
      page.getByText(/STOXA Sandbox/)
    ).toBeVisible()

    // Visiting an onboarding route redirects
    // directly back to the workspace.
    await page.goto('/choose-plan')

    await expect(page).toHaveURL(
      /\/workspace$/
    )

    await expect(adminBadge).toBeVisible()

    // Administrator must not enter subscription management.
    await page.goto('/workspace/subscription')

    await expect(
      page.getByRole('heading', {
        name: 'Application unavailable',
        exact: true,
      })
    ).toBeVisible()

    // Administrator identity remains available.
    await expect(adminBadge).toBeVisible()

    // Open the Account page from mobile navigation.
    const dock = page.getByRole(
      'navigation',
      {
        name: 'Workspace navigation',
      }
    )

    await dock.getByRole('link', {
      name: 'Account',
      exact: true,
    }).click()

    await expect(page).toHaveURL(
      /\/workspace\/account$/
    )

    // Verify administrator profile.
    await expect(
      page.getByText('Amani Mwangi', {
        exact: true,
      })
    ).toBeVisible()

    await expect(
      page.getByText(
        /Super Admin\s*·\s*Internal environment/
      )
    ).toBeVisible()

    // Verify responsive Account page.
    await expect.poll(
      () => page.evaluate(
        () => document.documentElement.scrollWidth
      )
    ).toBeLessThanOrEqual(320)

    // Sign out of the organisation workspace.
    await page.getByRole('main')
      .getByRole('button', {
        name: 'Sign out',
        exact: true,
      })
      .click()

    const confirmation = page.getByRole(
      'dialog',
      {
        name: 'Sign out of STOXA?',
      }
    )

    await expect(confirmation).toBeVisible()

    await confirmation.getByRole('button', {
      name: 'Sign out',
      exact: true,
    }).click()

    await expect(page).toHaveURL(
      /\/auth\/login$/
    )

    // Verify that sign-out reached the API.
    expect(state.signedOut).toBe(true)
    expect(state.signedIn).toBe(false)
  }
)

/**
 * TEST 3
 *
 * Regular customers cannot bypass onboarding or
 * obtain administrator workspace identity.
 */
test(
  'regular customer session never sees Administrator badge and cannot bypass onboarding via /workspace',
  async ({ page }) => {
    await page.setViewportSize({
      width: 1440,
      height: 900,
    })

    // Customer with incomplete onboarding.
    await workspaceSession(page, {
      step: 'CHOOSE_PLAN',
      subscription: customerSubscription,
    })

    await page.goto('/workspace')

    await expect(page).toHaveURL(
      /\/choose-plan$/
    )

    // Customer with completed onboarding.
    await workspaceSession(page, {
      step: 'COMPLETE',
      subscription: customerSubscription,
    })

    await page.goto(customerWorkspacePath)

    const banner = page.getByRole('banner')

    await expect(banner).toBeVisible()

    await expect(
      page.getByRole('main')
    ).toBeVisible()

    // Customer must not receive desktop administrator badge.
    await expect(
      banner.getByText('Admin', {
        exact: true,
      })
    ).toHaveCount(0)

    // Customer must not receive interactive admin badge.
    await expect(
      banner.getByRole('button', {
        name: /Administrator:/,
      })
    ).toHaveCount(0)

    // Also verify the mobile workspace.
    await page.setViewportSize({
      width: 390,
      height: 844,
    })

    await expect(
      banner.getByRole('button', {
        name: /Administrator:/,
      })
    ).toHaveCount(0)
  }
)

test('incorrect administrator password never reveals administrator confirmation', async ({ page }) => {
  const state = await mockAdminPreviewSession(page)
  await page.goto('/auth/login')
  const checkbox = page.getByRole('checkbox', { name: 'Sign in as administrator' })
  await page.getByLabel('Username or email').fill('amani.super')
  await expect(checkbox).toHaveCount(0)
  await page.getByLabel('Password', { exact: true }).fill('incorrect-password')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByText('Check your username or email and password, then try again.', { exact: true })).toBeVisible()
  await expect(checkbox).toHaveCount(0)
  expect(state.signedIn).toBe(false)
})
