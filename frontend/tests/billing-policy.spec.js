import { expect, test } from '@playwright/test'
import { businessModules, calculateConfiguration, createCatalogue, emptyConfiguration } from '../src/modules/subscriptions/data/subscriptionConfiguration.js'
import { parseTrialOffer, trialMonths, trialVerificationAmountMinor } from '../src/modules/subscriptions/services/subscriptionLifecycle.js'
import { offer } from './fixtures/checkout.js'

test('disabled tax keeps the quoted subscription total equal to its subtotal', () => {
  const catalogue = createCatalogue({
    enabled: true,
    preorders: true,
    starterWarehouses: 0,
    released: businessModules.map(module => module.code),
  })
  const calculation = calculateConfiguration(catalogue, emptyConfiguration('STARTER'))

  expect(catalogue.tax).toEqual({ mode: 'DISABLED', rateBps: 0 })
  expect(calculation.taxMinor).toBe(0)
  expect(calculation.totalMinor).toBe(calculation.subtotalMinor)
  expect(calculation.gates).toEqual([])

  const taxed = createCatalogue({ ...catalogue, taxMode: 'EXCLUSIVE', taxBps: 1600 })
  const taxedCalculation = calculateConfiguration(taxed, emptyConfiguration('STARTER'))
  expect(taxedCalculation.taxMinor).toBeGreaterThan(0)
  expect(taxedCalculation.totalMinor).toBe(taxedCalculation.subtotalMinor + taxedCalculation.taxMinor)
})

test('new Enterprise trial offers use the shared one-month policy', () => {
  expect(trialMonths).toBe(1)
  expect(trialVerificationAmountMinor).toBe(5000)
  expect(parseTrialOffer(offer)).toEqual(offer)
})
