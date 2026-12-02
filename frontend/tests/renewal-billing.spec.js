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
  await expect(page.getByRole('button', { name: 'Pay with MPESA TILL' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Pay with CARD' }).click()
  await expect(page.getByRole('button', { name: 'Pay by card', exact: true })).toBeVisible()
  expect(starts).toHaveLength(1)
  expect(starts[0]).toMatchObject({ method: 'CARD', expectedAmountMinor: 1234500 })
  expect(starts[0].idempotencyKey).toBeTruthy()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Pay by card', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pay with CARD' })).toHaveCount(0)
  expect(starts).toHaveLength(1)
})
test('PesaLink instructions survive reload and checking settlement removes payment controls', async ({ page }) => {
  const billing = await setup(page)
  billing.collections = [{ id: 'bank-1', invoiceId: invoice.id, method: 'PESALINK', status: 'PENDING', material: { bankName: 'Example bank', bankAccountNumber: '1234567', bankAccountName: 'STOXA', bankNarration: 'REQUIRED-REFERENCE', expiresAt: '2026-12-02T00:25:00Z' } }]
  await page.route(`**${base}/collections/bank-1`, async route => {
    billing.collections[0].status = 'PAID'
    billing.invoices = [{ ...invoice, status: 'PAID' }]
    await route.fulfill({ json: billing.collections[0] })
  })
  await page.goto('/account/subscription')
  await expect(page.getByText(/Required narration: REQUIRED-REFERENCE/)).toBeVisible()
  await page.reload()
  await expect(page.getByText(/Required narration: REQUIRED-REFERENCE/)).toBeVisible()
  await page.getByRole('button', { name: 'Check this payment' }).click()
  await expect(page.getByRole('button', { name: 'Check this payment' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Pay with PESALINK' })).toHaveCount(0)
})
