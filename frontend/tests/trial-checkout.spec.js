import { expect, test } from '@playwright/test'
import { mockCheckout, offer, organisationId, savedSelection, trialVerification } from './fixtures/checkout.js'

const checkoutPath = '/onboarding/checkout'
const dashboardPath = '/organisations/' + organisationId + '/dashboard'

function completedStep(page, label) {
  return page.getByRole('navigation', { name: 'Registration progress' })
    .getByRole('link', { name: label + ' (completed)', exact: true })
}

async function choosePlan(page, { plan = 'Enterprise', trial = false, annual = false } = {}) {
  await page.goto('/choose-plan', { waitUntil: 'domcontentloaded' })
  await page.getByRole('radio', { name: plan, exact: true }).check()
  await page.getByRole('button', {
    name: trial ? 'Start Free Trial' : plan === 'Enterprise' ? 'Subscribe Now' : 'Continue to billing',
    exact: true,
  }).click()
  await expect(page.getByRole('heading', { name: 'Select billing cycle' })).toBeVisible()
  if (annual) await page.getByRole('radio', { name: /annual/i }).check()
  await reviewPublishedPlan(page)
  await page.getByRole('link', { name: 'Continue to Payment', exact: true }).click()
}

async function reviewPublishedPlan(page) {
  await page.getByRole('button', { name: 'Continue to Configuration' }).click()
  await page.getByRole('link', { name: 'Continue to Review' }).click()
}

async function startPaidCard(page) {
  await page.getByRole('radio', { name: 'Debit or credit card' }).check()
  await page.getByRole('button', { name: 'Continue with card' }).click()
  await expect(page.getByRole('heading', { name: 'Payment status', exact: true })).toBeVisible()
}

test('eligible Enterprise trial has an annual quote and requires explicit billing consent', async ({ page }) => {
  const api = await mockCheckout(page, { delayStart: 150 })
  await choosePlan(page, { trial: true, annual: true })
  await expect(page.getByText('1 calendar month', { exact: true })).toBeVisible()
  await expect(page.getByText('Verification charge today', { exact: true })).toBeVisible()
  await expect(page.getByText('KES 50', { exact: true })).toBeVisible()
  await expect(page.getByText('KES 383,990.40', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('4 May 2027', { exact: true })).toBeVisible()
  await page.getByRole('radio', { name: 'Debit or credit card' }).check()
  const consent = page.getByRole('checkbox')
  const submit = page.getByRole('button', { name: 'Verify card and start free trial' })
  await expect(consent).not.toBeChecked()
  await expect(submit).toBeDisabled()
  await consent.check()
  await expect(submit).toBeEnabled()
  await page.locator('form.registration-form').evaluate(form => {
    form.requestSubmit()
    form.requestSubmit()
  })
  await expect(page.getByRole('heading', { name: 'Payment status', exact: true })).toBeVisible()
  expect(api.starts).toHaveLength(1)
  expect(api.starts[0]).toMatchObject({
    arrangement: 'ENTERPRISE_TRIAL', expectedAmountMinor: trialVerification.amountMinor, billingCycle: 'ANNUAL',
    consent: { accepted: true, termsVersion: offer.terms.version },
  })
  expect(api.starts[0].idempotencyKey).toBeTruthy()
})

test('missing eligibility and previously consumed trials retain paid Enterprise selection', async ({ page }) => {
  const api = await mockCheckout(page, { eligible: null })
  await page.goto('/choose-plan', { waitUntil: 'domcontentloaded' })
  await page.getByRole('radio', { name: 'Enterprise', exact: true }).check()
  await page.getByRole('button', { name: 'Start Free Trial' }).click()
  await expect(page.getByText(/couldn’t confirm trial eligibility/)).toBeVisible()
  api.eligible = false
  await page.getByRole('button', { name: 'Start Free Trial' }).click()
  await expect(page.getByText('A trial was previously used.')).toBeVisible()
  await page.getByRole('button', { name: 'Subscribe Now' }).click()
  await reviewPublishedPlan(page)
  await page.getByRole('link', { name: 'Continue to Payment', exact: true }).click()
  await expect(page.getByText('KES 39,999', { exact: true })).toBeVisible()
  await startPaidCard(page)
  expect(api.starts[0]).toMatchObject({ expectedAmountMinor: 3999900, billingCycle: 'MONTHLY', method: 'CARD' })
  expect(api.starts[0].arrangement).toBeUndefined()
})

test('disabled Enterprise trial is absent from onboarding and a direct trial link cannot request eligibility', async ({ page }) => {
  let eligibilityCalls = 0
  await mockCheckout(page, { trialFeatureEnabled: false })
  await page.route('**/api/organisations/*/subscription/trial', route => {
    eligibilityCalls += 1
    return route.fulfill({ json: { eligible: false } })
  })
  await page.goto('/choose-plan?plan=ENTERPRISE&trial=1')
  await expect(page.getByRole('radio', { name: 'Enterprise', exact: true })).toBeChecked()
  await expect(page.getByRole('button', { name: 'Start Free Trial' })).toHaveCount(0)
  await expect(page.getByText('Enterprise Pack free trial')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Subscribe Now' })).toBeVisible()
  expect(eligibilityCalls).toBe(0)
})

test('configuration and quote review work with the published catalogue and no add-on API', async ({ page }) => {
  const api = await mockCheckout(page)
  await page.goto('/choose-plan')
  await page.getByRole('radio', { name: 'Growth', exact: true }).check()
  await page.getByRole('button', { name: 'Continue to billing' }).click()
  await page.getByRole('radio', { name: /annual/i }).check()
  await page.getByRole('button', { name: 'Continue to Configuration' }).click()
  await expect(page.getByRole('heading', { name: 'Configure your subscription' })).toBeVisible()
  await expect(page.getByText(/Module and capacity add-ons are currently unavailable/)).toBeVisible()
  await expect(page.getByRole('region', { name: 'Included modules' }).getByRole('listitem')).toHaveCount(6)
  await page.getByRole('link', { name: 'Continue to Review' }).click()
  await expect(page.getByRole('heading', { name: 'Review your subscription.' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Payment summary' }).getByText('KES 76,790.40', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Review your subscription.' })).toBeVisible()
  await page.getByRole('link', { name: 'Edit subscription', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Configure your subscription' })).toBeVisible()
  await page.getByRole('link', { name: 'Continue to Review' }).click()
  await page.getByRole('link', { name: 'Continue to Payment', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Complete your subscription', exact: true })).toBeVisible()
  expect(api.starts).toHaveLength(0)
})

test('unsupported trial verification is unavailable and sends no payment request', async ({ page }) => {
  const api = await mockCheckout(page, { verificationSupported: false })
  await choosePlan(page, { trial: true })
  await expect(page.getByText(/Payment verification for the free trial is currently unavailable/)).toBeVisible()
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  expect(api.starts).toHaveLength(0)
})

test('a legacy KES 3 quote cannot start new trial verification', async ({ page }) => {
  const api = await mockCheckout(page, { verification: { ...trialVerification, amountMinor: 300 } })
  await choosePlan(page, { trial: true })
  await expect(page.getByRole('heading', { name: 'Activate your free trial' })).toBeVisible()
  await expect(page.getByText(/Payment verification for the free trial is currently unavailable/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Verify card and start free trial' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Payments securely processed by Paystack' }))
    .toHaveAttribute('href', 'https://paystack.com/safe/')
  expect(api.starts).toHaveLength(0)
})

test('a charge-only trial quote cannot bypass the promised refund terms', async ({ page }) => {
  const api = await mockCheckout(page, { verification: { ...trialVerification, mode: 'CHARGE' } })
  await choosePlan(page, { trial: true })
  await expect(page.getByText(/Payment verification for the free trial is currently unavailable/)).toBeVisible()
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  expect(api.starts).toHaveLength(0)
})

test('switching trial payment methods requires fresh consent and shows manual renewal', async ({ page }) => {
  const api = await mockCheckout(page)
  await choosePlan(page, { trial: true })
  await page.getByRole('radio', { name: 'Debit or credit card' }).check()
  await page.getByRole('checkbox').check()
  await expect(page.getByRole('button', { name: 'Verify card and start free trial' })).toBeEnabled()
  await page.getByRole('radio', { name: 'M-PESA', exact: true }).check()
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  await expect(page.getByText(/make a new payment manually when the trial ends/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Verify with M-PESA' })).toBeDisabled()
  expect(api.starts).toHaveLength(0)
})

for (const { method, label, submitLabel } of [
  { method: 'MPESA', label: 'M-PESA', submitLabel: 'Verify with M-PESA' },
  { method: 'MPESA_TILL', label: 'M-PESA Till', submitLabel: 'Verify with M-PESA Till' },
  { method: 'PESALINK', label: 'PesaLink', submitLabel: 'Verify with PesaLink' },
]) {
  test(`Enterprise trial can start ${label} verification without card authorisation`, async ({ page }) => {
    const api = await mockCheckout(page)
    await choosePlan(page, { trial: true })
    await page.getByRole('radio', { name: label, exact: true }).check()
    if (method === 'MPESA') await page.getByLabel('M-PESA phone number').fill('0712 345 678')
    if (method === 'MPESA_TILL') await page.getByLabel('Business Till number').fill('123456')
    await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: submitLabel, exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Payment verification pending' })).toBeVisible()
    await expect(page.getByText('Verification charge', { exact: true })).toBeVisible()
    if (method === 'PESALINK') {
      await expect(page.getByRole('heading', { name: 'PesaLink bank transfer' })).toBeVisible()
      await expect(page.getByText('TRIAL-VERIFY')).toBeVisible()
    }
    expect(api.starts).toHaveLength(1)
    expect(api.starts[0]).toMatchObject({
      arrangement: 'ENTERPRISE_TRIAL', method, expectedAmountMinor: trialVerification.amountMinor,
      consent: { accepted: true, termsVersion: offer.terms.version },
    })
    if (method === 'MPESA') expect(api.starts[0].phoneNumber).toBe('+254712345678')
    if (method === 'MPESA_TILL') expect(api.starts[0].tillNumber).toBe('123456')
    expect(api.starts[0].idempotencyKey).toBeTruthy()
  })
}

test('a hosted method routes only after payment confirmation and explains unavailable channels', async ({ page }) => {
  const url = 'https://checkout.paystack.com/local-test-session'
  const api = await mockCheckout(page, {
    paidMethods: [
      { method: 'PESALINK', available: true, checkoutExperience: 'HOSTED' },
      { method: 'MPESA_TILL', available: false, reason: 'M-PESA Till is awaiting merchant availability.' },
    ],
    hostedCheckoutUrl: url,
  })
  await page.route(url, route => route.fulfill({ contentType: 'text/html', body: '<h1>Hosted checkout test</h1>' }))
  await choosePlan(page, { plan: 'Starter' })
  await expect(page.getByRole('radio', { name: 'M-PESA Till' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'M-PESA Till' })).toBeDisabled()
  await expect(page.getByText('M-PESA Till is awaiting merchant availability.')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'M-PESA', exact: true })).toBeDisabled()
  await page.getByRole('radio', { name: 'PesaLink', exact: true }).check()
  expect(api.starts).toHaveLength(0)
  await page.getByRole('button', { name: 'Pay with PesaLink', exact: true }).click()
  await expect(page).toHaveURL(url)
  expect(api.starts).toHaveLength(1)
  expect(api.starts[0]).toMatchObject({ method: 'PESALINK', expectedAmountMinor: 299_900 })
})

test('paid checkout lets customers select both M-PESA methods when the quote enables them', async ({ page }) => {
  const api = await mockCheckout(page, {
    paidMethods: [
      { method: 'CARD', available: true },
      { method: 'MPESA', available: true },
      { method: 'MPESA_TILL', available: true },
      { method: 'PESALINK', available: false, reason: 'Bank transfers are temporarily unavailable.' },
    ],
  })
  await choosePlan(page, { plan: 'Starter' })
  await page.getByRole('radio', { name: 'M-PESA', exact: true }).check()
  await expect(page.getByLabel('M-PESA phone number')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pay with M-PESA', exact: true })).toBeEnabled()
  await page.getByRole('radio', { name: 'M-PESA Till' }).check()
  await expect(page.getByLabel('Business Till number')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pay with M-PESA Till' })).toBeEnabled()
  await expect(page.getByRole('radio', { name: 'PesaLink', exact: true })).toBeDisabled()
  expect(api.starts).toHaveLength(0)
})

test('the step tracker, browser Back and refresh keep the prior paid attempt and only allow confirmed retries', async ({ page }) => {
  const api = await mockCheckout(page)
  await choosePlan(page, { plan: 'Starter' })
  await startPaidCard(page)
  await completedStep(page, 'Payment').click()
  await expect(page.getByRole('heading', { name: 'Review your payment' })).toBeVisible()
  await expect(page.getByText('Payment pending', { exact: false })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try another payment' })).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Review your payment' })).toBeVisible()
  await page.getByRole('link', { name: 'View payment status' }).click()
  await expect(page.getByRole('heading', { name: 'Payment status', exact: true })).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(new RegExp(checkoutPath + '$'))
  expect(api.starts).toHaveLength(1)

  api.attempt = { ...api.attempt, status: 'CANCELLED', retryAllowed: true }
  await page.getByRole('button', { name: 'Check again', exact: true }).click()
  await page.getByRole('button', { name: 'Try another payment' }).click()
  await startPaidCard(page)
  expect(api.starts).toHaveLength(2)
  expect(api.starts[1].retryOfPaymentId).toBeUndefined()
  expect(api.starts[1].idempotencyKey).not.toBe(api.starts[0].idempotencyKey)
})

test('Paystack popup callbacks leave trial activation dependent on confirmed backend state', async ({ page }) => {
  const api = await mockCheckout(page)
  await choosePlan(page, { trial: true })
  await page.getByRole('radio', { name: 'Debit or credit card' }).check()
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Verify card and start free trial' }).click()
  await page.getByRole('button', { name: 'Open Paystack verification' }).click()
  await expect.poll(() => page.evaluate(() => globalThis.testPaystack?.accessCode)).toBe('local-inline-checkout-code')
  await page.evaluate(() => globalThis.testPaystack.onCancel())
  await expect(page.getByRole('link', { name: 'Continue to activation' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Open Paystack verification' }).click()
  await expect.poll(() => page.evaluate(() => Boolean(globalThis.testPaystack?.onSuccess))).toBe(true)
  api.attempt = { ...api.attempt, trial: { ...api.attempt.trial, verificationStatus: 'PENDING' } }
  await page.evaluate(() => globalThis.testPaystack.onSuccess())
  await expect(page.getByRole('heading', { name: 'Payment verification pending' })).toBeVisible()
  await expect(page.getByText('STOXA is waiting for Paystack to confirm the card verification. Check again shortly.')).toBeVisible()
  await expect(page.getByText(/Card verification is unavailable/)).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Continue to activation' })).toHaveCount(0)

  api.attempt = { ...api.attempt, status: 'CONFIRMED', trial: {
    ...api.attempt.trial, verificationStatus: 'VERIFIED', activationStatus: 'PENDING',
  } }
  await page.getByRole('button', { name: 'Check again' }).click()
  await expect(page.getByRole('heading', { name: 'Payment method verified' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Trial activation pending' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open dashboard' })).toHaveCount(0)
  await completedStep(page, 'Payment').click()
  await expect(page.getByRole('heading', { name: 'Review your payment' })).toBeVisible()
  await page.getByRole('link', { name: 'Continue to activation' }).click()
  await expect(page.getByRole('heading', { name: 'Organisation activation', exact: true })).toBeVisible()
  await completedStep(page, 'Payment status').click()
  await expect(page.getByRole('heading', { name: 'Payment method verified' })).toBeVisible()
  await page.getByRole('link', { name: 'Continue to activation' }).click()
  await expect(page.getByRole('heading', { name: 'Organisation activation', exact: true })).toBeVisible()
  api.attempt = { ...api.attempt, trial: {
    ...api.attempt.trial, activationStatus: 'ACTIVE', organisationStatus: 'ACTIVE',
  } }
  api.step = 'COMPLETE'
  api.subscription = {
    ...subscriptionBase, status: 'ACTIVE_TRIAL', arrangement: 'ENTERPRISE_TRIAL', accessGranted: true,
    verificationStatus: 'VERIFIED',
  }
  await expect(page.getByRole('heading', { name: 'Trial activated', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Go to dashboard' }).click()
  await expect(page).toHaveURL(new RegExp(dashboardPath + '$'))
  expect(api.starts).toHaveLength(1)
})

test('interrupted trial checkout preserves the selected arrangement and refuses a duplicate', async ({ page }) => {
  const api = await mockCheckout(page, {
    step: 'COMPLETE_PAYMENT',
    selection: savedSelection('ENTERPRISE', 'ANNUAL', true),
    attempt: {
      paymentId: 'saved-trial', method: 'CARD', status: 'PROCESSING', amountMinor: trialVerification.amountMinor, currency: 'KES',
      arrangement: 'ENTERPRISE_TRIAL', retryAllowed: false,
      trial: {
        verificationStatus: 'PENDING', activationStatus: 'NOT_STARTED', organisationStatus: 'NOT_STARTED',
        verificationMode: trialVerification.mode, verificationAmountMinor: trialVerification.amountMinor,
      },
    },
  })
  await page.goto(checkoutPath)
  await expect(page.getByText(/Enterprise trial selection and billing cycle are saved/)).toBeVisible()
  await page.getByRole('link', { name: 'View payment status' }).click()
  await expect(page.getByRole('heading', { name: 'Payment verification pending' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Payment verification pending' })).toBeVisible()
  await completedStep(page, 'Payment').click()
  await expect(page.getByText(/Enterprise trial selection and billing cycle are saved/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try another payment' })).toHaveCount(0)
  expect(api.starts).toHaveLength(0)
})

test('browser Back revisits account and verified email without restarting registration', async ({ page }) => {
  await mockCheckout(page, { signedOut: true })
  let signups = 0
  let verifications = 0
  await page.route('**/api/auth/organisation/signup', async route => {
    signups += 1
    expect(route.request().postDataJSON().username).toBe('test.owner')
    await route.fulfill({ status: 202, json: {
      nextStep: 'VERIFY_EMAIL', challengeId: 'test-email-challenge', expiresAt: new Date(Date.now() + 600000).toISOString(),
    } })
  })
  await page.route('**/api/auth/organisation/email-verification/verify', async route => {
    verifications += 1
    await route.fulfill({ json: {
      nextStep: 'REGISTER_ORGANISATION', emailVerified: true, accountStatus: 'ACTIVE', csrfToken: 'test-registration-csrf',
    } })
  })
  await page.goto('/create-account')
  await page.getByLabel('First name', { exact: true }).fill('Test')
  await page.getByLabel('Username', { exact: true }).fill('Test.Owner')
  await page.getByLabel('Last name', { exact: true }).fill('Owner')
  await page.getByLabel('Email address', { exact: true }).fill('owner@example.test')
  await page.getByLabel('Phone number', { exact: true }).fill('+254712345678')
  await page.getByLabel('Create password', { exact: true }).fill('ExamplePassword1!')
  await page.getByLabel('Confirm password', { exact: true }).fill('ExamplePassword1!')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Create Account', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Verify your email' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Account details' })).toBeVisible()
  await page.getByRole('button', { name: 'Edit details', exact: true }).click()
  await expect(page.getByText('Verify your email before saving changes to your account details.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Use a different email' })).toBeVisible()
  await page.getByRole('link', { name: 'Continue to verification' }).click()
  await page.getByLabel('Verification code', { exact: true }).fill('123456')
  await expect(page).toHaveURL(/\/register-organisation$/)
  await page.goBack()
  await expect(page.getByText('Your email address is confirmed.')).toBeVisible()
  await expect(page.getByLabel('Verification code', { exact: true })).toHaveCount(0)
  expect(signups).toBe(1)
  expect(verifications).toBe(1)
})

test('previous registration steps can be reviewed without reopening account or payment submission', async ({ page }) => {
  const api = await mockCheckout(page)
  await choosePlan(page, { plan: 'Starter', annual: true })
  await startPaidCard(page)
  const navigation = page.getByRole('navigation', { name: 'Registration progress' })
  await expect(navigation.getByRole('link', { name: 'Activation' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Back', exact: true })).toHaveCount(0)
  const billingCircle = completedStep(page, 'Billing cycle')
  await expect(billingCircle).toHaveClass('step-number')
  await expect(billingCircle).toHaveText('✓')
  await expect(billingCircle).toHaveCSS('text-decoration-line', 'none')
  await navigation.getByText('Billing cycle', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Payment status', exact: true })).toBeVisible()
  await billingCircle.click()
  await expect(page.getByRole('radio', { name: /annual/i })).toBeChecked()
  await completedStep(page, 'Choose plan').click()
  await expect(page.getByRole('radio', { name: 'Starter', exact: true })).toBeChecked()
  await completedStep(page, 'Register organisation').click()
  await expect(page.getByRole('heading', { name: 'Organisation registered' })).toBeVisible()
  await completedStep(page, 'Verify email').click()
  await expect(page.getByText('Your email address is confirmed.')).toBeVisible()
  await completedStep(page, 'Create account').click()
  await expect(page.getByRole('heading', { name: 'Account details' })).toBeVisible()
  await expect(page.getByText('owner@example.test', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Account details' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Create Account', exact: true })).toHaveCount(0)
  expect(api.starts).toHaveLength(1)
  expect(api.selection.billingCycle).toBe('ANNUAL')
})

test('an authenticated profile update retains the saved plan and pending payment', async ({ page }) => {
  const api = await mockCheckout(page)
  const updated = { firstName: 'Revised', lastName: 'Owner', phoneNumber: '+254712345679', username: 'revised.owner' }
  await page.route('**/api/auth/organisation/profile', async route => {
    expect(route.request().method()).toBe('POST')
    expect(route.request().headers()['x-csrf-token']).toBe('test-csrf')
    expect(route.request().postDataJSON()).toEqual({ ...updated, jobTitle: '' })
    await route.fulfill({ json: { account: { ...updated, email: 'owner@example.test' } } })
  })
  await choosePlan(page, { plan: 'Starter', annual: true })
  await startPaidCard(page)
  await completedStep(page, 'Create account').click()
  await page.getByRole('button', { name: 'Edit details', exact: true }).click()
  await expect(page.getByText('Verified email', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Email address', { exact: true })).toHaveCount(0)
  const username = page.getByLabel('Username', { exact: true })
  await expect(username).toHaveValue('test.owner')
  await expect(username).toBeEditable()
  await username.fill('Revised.Owner')
  await page.getByLabel('First name', { exact: true }).fill(updated.firstName)
  await page.getByLabel('Last name', { exact: true }).fill(updated.lastName)
  await page.getByLabel('Phone number', { exact: true }).fill(updated.phoneNumber)
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Revised Owner', { exact: true })).toBeVisible()
  await expect(page.getByText('revised.owner', { exact: true })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Payment status', exact: true })).toBeVisible()
  await completedStep(page, 'Payment').click()
  await expect(page.getByText(/Starter selection and billing cycle are saved/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try another payment' })).toHaveCount(0)
  expect(api.selection.billingCycle).toBe('ANNUAL')
  expect(api.starts).toHaveLength(1)
})

test('unavailable profile editing keeps the draft and allows cancellation', async ({ page }) => {
  await mockCheckout(page)
  await page.goto('/choose-plan')
  await completedStep(page, 'Create account').click()
  await page.getByRole('button', { name: 'Edit details', exact: true }).click()
  await page.getByLabel('First name', { exact: true }).fill('Draft')
  await page.getByLabel('Last name', { exact: true }).fill('Owner')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Account editing is currently unavailable. You can continue onboarding.')).toBeVisible()
  await expect(page.getByLabel('First name', { exact: true })).toHaveValue('Draft')
  await page.getByRole('button', { name: 'Cancel edit' }).click()
  await expect(page.getByText('Test', { exact: true })).toBeVisible()
})

test('failed trial verification and refund status are rendered without enabling an unapproved retry', async ({ page }) => {
  const api = await mockCheckout(page, {
    step: 'COMPLETE_PAYMENT', selection: savedSelection('ENTERPRISE', 'MONTHLY', true),
    attempt: {
      paymentId: 'failed-trial', method: 'CARD', status: 'FAILED', amountMinor: trialVerification.amountMinor, currency: 'KES',
      arrangement: 'ENTERPRISE_TRIAL', retryAllowed: false,
      trial: {
        verificationStatus: 'FAILED', activationStatus: 'NOT_STARTED', organisationStatus: 'NOT_STARTED',
        verificationMode: trialVerification.mode, verificationAmountMinor: trialVerification.amountMinor, refundStatus: 'PENDING',
      },
    },
  })
  await page.goto('/onboarding/payment/' + organisationId + '/failed-trial')
  await expect(page.getByRole('heading', { name: 'Payment verification unsuccessful' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Verification refund pending' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Retry payment' })).toHaveCount(0)
  api.attempt.trial.refundStatus = 'COMPLETED'
  await page.getByRole('button', { name: 'Check again' }).click()
  await expect(page.getByRole('heading', { name: 'Verification refund processed' })).toBeVisible()
  expect(api.starts).toHaveLength(0)
})

test('a signed-out user cannot open an organisation payment or complimentary activation', async ({ page }) => {
  const api = await mockCheckout(page, { signedOut: true })
  await page.goto('/onboarding/payment/' + organisationId + '/other-attempt')
  await expect(page).toHaveURL(/\/auth\/login$/)
  await page.goto('/onboarding/complimentary/' + organisationId)
  await expect(page).toHaveURL(/\/auth\/login$/)
  expect(api.starts).toHaveLength(0)
  expect(api.statusReads).toBe(0)
})

const subscriptionBase = { planName: 'Enterprise', includedUsers: 100, moduleCodes: ['POINT_OF_SALE'], billingCycle: 'MONTHLY' }

test('complimentary activation comes from the backend and shows no payment controls', async ({ page }) => {
  const api = await mockCheckout(page, {
    activation: {
      arrangement: 'COMPLIMENTARY', authorized: true, status: 'PENDING', planName: 'Enterprise',
      paymentExempt: true, amountMinor: 0, autoRenewal: false, expiresAt: '2027-12-01T07:00:00Z',
    },
    subscription: {
      ...subscriptionBase, arrangement: 'COMPLIMENTARY', status: 'ACTIVE_COMPLIMENTARY',
      billingCycle: null, accessGranted: true, currentAmountMinor: 0, paymentExempt: true, autoRenewal: false,
    },
  })
  await page.goto('/choose-plan', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { name: 'Complimentary access', exact: true })).toBeVisible()
  await expect(page.getByText('Approved', { exact: true })).toBeVisible()
  api.step = 'COMPLETE'
  api.activation = undefined
  api.subscription.complimentary = { expiresAt: '2027-12-01T07:00:00Z' }
  await page.getByRole('button', { name: 'Check again' }).click()
  await page.getByRole('link', { name: 'Open dashboard' }).click()
  await expect(page).toHaveURL(new RegExp(dashboardPath + '$'))
  await page.getByRole('link', { name: 'Open Subscription', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Billing details' })).toBeVisible()
  expect(api.starts).toHaveLength(0)
})

test('billing displays trial, expiry, conversion and authorised actions from workspace data', async ({ page }) => {
  const api = await mockCheckout(page, {
    step: 'COMPLETE',
    subscription: {
      ...subscriptionBase, status: 'ACTIVE_TRIAL', arrangement: 'ENTERPRISE_TRIAL', accessGranted: true,
      currentAmountMinor: 0, upcomingAmountMinor: 3999900, nextBillingAt: '2027-05-04T07:00:00Z',
      trial: { startAt: '2026-12-04T07:00:00Z', expiresAt: '2027-05-04T07:00:00Z', discountBps: 10000 },
      verificationStatus: 'VERIFIED', autoRenewal: true, refundStatus: 'PENDING', actions: ['CANCEL_RENEWAL'],
      notices: [{ id: 'trial-reminder', type: 'TRIAL_EXPIRY_7_DAYS', at: '2027-04-27T07:00:00Z' }],
      billingHistory: [],
    },
  })
  await page.goto('/account/subscription')
  await expect(page.getByText('Active free trial', { exact: true })).toBeVisible()
  await expect(page.getByText('Trial expires in 7 days', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Cancel automatic renewal' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click()
  await expect.poll(() => api.actions.length).toBe(1)
  api.subscription = { ...api.subscription, status: 'TRIAL_EXPIRED', accessGranted: false, autoRenewal: false, actions: [] }
  await page.reload()
  await expect(page.getByText('Trial expired', { exact: true })).toBeVisible()
  api.subscription = { ...subscriptionBase, status: 'ACTIVE', arrangement: 'PAID', accessGranted: true, currentAmountMinor: 3999900 }
  await page.reload()
  await expect(page.getByText('Active', { exact: true })).toBeVisible()
})

test('a provider initialization rejection displays an actionable failure', async ({ page }) => {
  const api = await mockCheckout(page, { rejectStart: true })
  await choosePlan(page, { plan: 'Starter' })
  await page.getByRole('radio', { name: 'Debit or credit card' }).check()
  await page.getByRole('button', { name: 'Continue with card' }).click()
  await expect(page.getByText('Paystack declined checkout initialization.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Check payment request' })).toHaveCount(0)
  expect(api.starts).toHaveLength(1)
})

test('card popup errors trigger an immediate provider check and preserve the retry path', async ({ page }) => {
  const api = await mockCheckout(page)
  await choosePlan(page, { plan: 'Starter' })
  await startPaidCard(page)
  await page.getByRole('button', { name: 'Pay by card' }).click()
  await expect.poll(() => page.evaluate(() => Boolean(globalThis.testPaystack?.onError))).toBe(true)
  api.attempt = { ...api.attempt, status: 'FAILED', retryAllowed: true }
  await page.evaluate(() => globalThis.testPaystack.onError())
  await expect.poll(() => api.immediateStatusReads).toBeGreaterThan(0)
  await expect(page.getByRole('button', { name: 'Retry payment' })).toBeVisible()
  expect(api.starts).toHaveLength(1)
})

test('completed steps are keyboard accessible on mobile and a failed lookup keeps checkout locked', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const api = await mockCheckout(page)
  await choosePlan(page, { plan: 'Starter' })
  await startPaidCard(page)
  const back = completedStep(page, 'Payment')
  const tracker = page.getByRole('navigation', { name: 'Registration progress' })
  await expect(tracker.getByText(/Stage \d+ of \d+/)).toHaveCount(0)
  await expect(tracker.locator('[aria-current="step"] .step-number')).toHaveCSS('background-color', 'rgb(139, 124, 199)')
  await expect(back).toHaveCSS('background-color', 'rgb(90, 59, 140)')
  await back.focus()
  await expect(back).toBeFocused()
  await back.press('Enter')
  await expect(page.getByRole('heading', { name: 'Review your payment' })).toBeVisible()
  expect(await page.evaluate(() => globalThis.document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.route(/\/payments\/attempt-1(?:\?.*)?$/, route => route.fulfill({ status: 503, json: {} }))
  await page.getByRole('button', { name: 'Check again' }).click()
  await expect(page.getByText(/couldn’t check this payment/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try another payment' })).toHaveCount(0)
  expect(api.starts).toHaveLength(1)
})
