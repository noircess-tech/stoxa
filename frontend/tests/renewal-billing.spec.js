import { expect, test } from '@playwright/test'
import { workspaceSession, subscription } from '../src/modules/workspace/tests/fixtures.js'
import { organisationId } from './fixtures/checkout.js'
const base = `/api/organisations/${organisationId}/subscription`
const invoice = { id: 'renewal-1', amountMinor: 1234500, currency: 'KES', status: 'OPEN', dueAt: '2026-12-02T00:00:00Z', methods: [{ method: 'CARD', available: true }, { method: 'PESALINK', available: true }, { method: 'MPESA_TILL', available: false }] }
async function setup(page) {
  await workspaceSession(page, { subscription: { ...subscription, arrangement: 'PAID', billingManagement: true } })
  const billing = { invoices: [invoice], collections: [] }
  await page.route(`**${base}/billing`, route => route.fulfill({ json: billing }))
  return billing
}
test('invoice checkout confirms the server amount, uses CSRF and resumes a pending card after reload', async ({ page }) => {
  const billing = await setup(page)
  const starts = []
  await page.route(`**${base}/invoices/renewal-1/pay`, async route => {
    starts.push(route.request().postDataJSON())
    expect(route.request().headers()['x-csrf-token']).toBe('test-csrf')
    billing.collections = [{ id: 'collection-1', invoiceId: invoice.id, method: 'CARD', status: 'PENDING', material: { accessCode: 'access-fixture' } }]
    await route.fulfill({ json: billing.collections[0] })
  })
  await page.goto('/account/subscription')
  await expect(page.getByRole('heading', { name: 'Renewal invoices' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pay with M-PESA Till' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Pay with Debit or credit card' }).click()
  const confirmation = page.getByRole('dialog', { name: 'Confirm invoice payment' })
  await expect(confirmation).toContainText('KES 12,345')
  expect(starts).toHaveLength(0)
  await confirmation.getByRole('button', { name: 'Confirm payment' }).click()
  await expect(page.getByRole('button', { name: 'Pay by card', exact: true })).toBeVisible()
  expect(starts).toHaveLength(1)
  expect(starts[0]).toMatchObject({ method: 'CARD', expectedAmountMinor: 1234500 })
  expect(starts[0].idempotencyKey).toBeTruthy()
  await page.goto(`/organisation/${organisationId}?reference=provider-return`)
  await expect(page).toHaveURL(new RegExp(`/organisations/${organisationId}/dashboard/subscription$`))
  await page.reload()
  await expect(page.getByRole('button', { name: 'Pay by card', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pay with Debit or credit card' })).toHaveCount(0)
  expect(starts).toHaveLength(1)
})
test('PesaLink instructions survive reload and checking settlement removes payment controls', async ({ page }) => {
  const billing = await setup(page)
  billing.collections = [{ id: 'bank-1', invoiceId: invoice.id, method: 'PESALINK', status: 'PENDING', material: { bankName: 'Example bank', bankAccountNumber: '1234567', bankAccountName: 'STOXA', bankNarration: 'REQUIRED-REFERENCE', expiresAt: new Date(Date.now() + 25 * 60_000).toISOString() } }]
  await page.route(`**${base}/collections/bank-1`, async route => {
    billing.collections[0].status = 'PAID'
    billing.invoices = [{ ...invoice, status: 'PAID' }]
    await route.fulfill({ json: billing.collections[0] })
  })
  await page.goto('/account/subscription')
  await expect(page.getByText('REQUIRED-REFERENCE', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText('REQUIRED-REFERENCE', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Check this payment' }).click()
  await expect(page.getByRole('button', { name: 'Check this payment' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Pay with PesaLink' })).toHaveCount(0)
})

test('an unconfirmed renewal reuses its request key and a verified failure allows a fresh M-PESA attempt', async ({ page }) => {
  const billing = await setup(page)
  billing.invoices = [{ ...invoice, methods: [{ method: 'MPESA', available: true }, ...invoice.methods] }]
  const starts = []
  await page.route(`**${base}/invoices/renewal-1/pay`, route => {
    starts.push(route.request().postDataJSON())
    if (starts.length === 1) return route.fulfill({ status: 503, json: {} })
    const collection = { id: `wallet-${starts.length}`, invoiceId: invoice.id, method: 'MPESA', status: 'PENDING' }
    billing.collections.unshift(collection)
    return route.fulfill({ json: collection })
  })
  await page.route(`**${base}/collections/wallet-2`, route => {
    billing.collections[0].status = 'FAILED'
    return route.fulfill({ json: billing.collections[0] })
  })
  await page.goto('/account/subscription')
  const wallet = page.getByRole('button', { name: 'Pay with M-PESA', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Confirm invoice payment' })
  await wallet.click()
  await dialog.getByLabel('M-PESA phone number').fill('0712 345 678')
  await dialog.getByRole('button', { name: 'Confirm payment' }).click()
  await expect(dialog.getByRole('alert')).toContainText('Check this same request')
  await dialog.getByRole('button', { name: 'Check payment request' }).click()
  await expect(page.getByRole('button', { name: 'Check this payment' })).toBeVisible()
  expect(starts[1]).toEqual(starts[0])
  expect(starts[0]).toMatchObject({ method: 'MPESA', expectedAmountMinor: 1234500, phoneNumber: '+254712345678' })
  await page.getByRole('button', { name: 'Check this payment' }).click()
  await wallet.click()
  await dialog.getByLabel('M-PESA phone number').fill('0712 345 678')
  await dialog.getByRole('button', { name: 'Confirm payment' }).click()
  await expect(page.getByRole('button', { name: 'Check this payment' })).toBeVisible()
  expect(starts).toHaveLength(3)
  expect(starts[2].idempotencyKey).not.toBe(starts[0].idempotencyKey)
})
