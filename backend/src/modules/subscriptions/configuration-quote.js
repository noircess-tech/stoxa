import { randomUUID, createHash } from 'node:crypto'
import { AppError, conflict } from '../../utils/AppError.js'
import { calculateConfiguration, isSubscriptionConfiguration, catalogueVersion } from './configuration-pricing.js'
import { TRIAL_VERIFICATION_AMOUNT_MINOR } from './trial.catalogue.js'

const termsVersion = '2026-12-expansion-v1'
const fingerprint = catalogue => createHash('sha256').update(JSON.stringify(catalogue)).digest('hex')

export function makeQuote(draft, arrangement, catalogue, now = new Date()) {
  if (!catalogue.enabled) throw new AppError('CONFIGURATION_UNAVAILABLE', 'Expanded pricing awaits approved tax and module settings.', 503)
  if (!isSubscriptionConfiguration(draft)) throw new AppError('INVALID_CONFIGURATION', 'Check the configuration selections.', 400)
  const breakdown = calculateConfiguration(catalogue, draft)
  if (breakdown.issues.length || breakdown.gates.length) {
    throw new AppError('CONFIGURATION_BLOCKED', 'Review the subscription configuration.', 409,
      { details: { issues: [...breakdown.issues, ...breakdown.gates] } })
  }
  return { id: randomUUID(), version: catalogueVersion, termsVersion, arrangement, currency: 'KES',
    amountDueMinor: arrangement === 'ENTERPRISE_TRIAL' ? TRIAL_VERIFICATION_AMOUNT_MINOR : breakdown.totalMinor,
    expiresAt: new Date(now.getTime() + 30 * 60000).toISOString(), breakdown, catalogueFingerprint: fingerprint(catalogue) }
}

export function assertConfirmedQuote(row, input, catalogue, now = new Date()) {
  if (!row || row.stage !== 'PAYMENT' || !row.acceptedAt || !row.quote || row.quote.id !== input.configurationQuoteId) {
    throw conflict('QUOTE_CONFIRMATION_REQUIRED', 'Review and confirm your subscription quote before paying.')
  }
  const quote = row.quote
  if (!catalogue.enabled || quote.version !== catalogueVersion || Date.parse(quote.expiresAt) <= now.getTime() ||
      quote.catalogueFingerprint !== fingerprint(catalogue)) {
    throw conflict('QUOTE_EXPIRED', 'Pricing changed or your quote expired. Review a new quote.')
  }
  if (row.draft.planCode !== input.planCode || row.draft.billingCycle !== input.billingCycle || quote.arrangement !== input.arrangement) {
    throw conflict('QUOTE_CONFIRMATION_REQUIRED', 'Your selections changed. Confirm a new quote.')
  }
  return quote
}
