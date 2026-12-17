/**
 * The plan catalogue the web client renders on the plan-picker step.
 *
 * This is a fixed price list, not user data, so it is defined in code rather
 * than read from the SubscriptionPlan table. A public endpoint that queries the
 * database on every visit costs a connection for a list that changes only when
 * the business changes its pricing, and a catalogue mismatch would surface to
 * visitors as an empty page.
 *
 * The shape must satisfy the client's validator in
 * frontend/src/modules/subscriptions/services/subscriptionApi.js:
 *   - code is one of the codes it accepts
 *   - currency is exactly 'KES'
 *   - monthlyPriceMinor is a non-negative safe integer, in minor units
 *   - annualDiscountBps is an integer from 0 to 10000
 *   - includedUsers is a non-negative safe integer
 *   - every moduleCodes entry is its module name upper-cased with spaces as
 *     underscores, because the client maps those codes back to display names
 *
 * Anything that fails that validator makes the whole catalogue reject, which
 * the user sees as "We couldn't load subscription plans". The tests assert the
 * mapping rather than trusting it.
 */
const STARTER = ['POINT_OF_SALE', 'INVENTORY', 'SALES']
const GROWTH = [...STARTER, 'PRODUCT', 'PROCUREMENT', 'CRM']
const BUSINESS = [...GROWTH, 'FINANCE', 'WAREHOUSE', 'SRM', 'LOGISTICS']

export const planCatalogue = [
  {
    code: 'STARTER',
    name: 'Starter',
    currency: 'KES',
    monthlyPriceMinor: 299900,
    annualDiscountBps: 2000,
    includedUsers: 5,
    moduleCodes: STARTER,
  },
  {
    code: 'GROWTH',
    name: 'Growth',
    currency: 'KES',
    monthlyPriceMinor: 799900,
    annualDiscountBps: 2000,
    includedUsers: 15,
    moduleCodes: GROWTH,
  },
  {
    code: 'BUSINESS',
    name: 'Business',
    currency: 'KES',
    monthlyPriceMinor: 1999900,
    annualDiscountBps: 2000,
    includedUsers: 50,
    moduleCodes: BUSINESS,
  },
  {
    code: 'ENTERPRISE',
    name: 'Enterprise',
    currency: 'KES',
    monthlyPriceMinor: 3999900,
    annualDiscountBps: 2000,
    includedUsers: 100,
    moduleCodes: [...BUSINESS, 'HUMAN_RESOURCES', 'PROJECT'],
  },
]
