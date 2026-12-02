import { prisma } from '../../config/database.js'
import { AppError, conflict } from '../../utils/AppError.js'
import { configurationCatalogue } from './configuration.catalogue.js'
import { catalogueVersion } from './configuration-pricing.js'
import { makeQuote, assertConfirmedQuote } from './configuration-quote.js'

export async function confirmedPaymentQuote(organisationId, input) {
  const subscription = await prisma.subscription.findUnique({ where: { organisationId }, select: { configurationVersion: true } })
  if (!subscription?.configurationVersion) {
    if (input.configurationQuoteId) throw conflict('QUOTE_CONFIRMATION_REQUIRED', 'Save your configuration first.')
    return null
  }
  const row = await prisma.subscriptionConfiguration.findUnique({ where: { organisationId } })
  return assertConfirmedQuote(row, input, configurationCatalogue())
}

export async function getConfiguration(organisationId) {
  const row = await prisma.subscriptionConfiguration.findUnique({ where: { organisationId } })
  return { configuration: row ?? { stage: 'CONFIGURATION', draft: null, quote: null, issues: [] } }
}

export async function saveConfiguration(organisationId, body) {
  if (!body || !['configure', 'confirm'].includes(body.action)) throw new AppError('INVALID_REQUEST', 'Choose a configuration action.', 400)
  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organisationId}, 0))::text`
    const subscription = await tx.subscription.findUnique({ where: { organisationId }, include: { plan: true } })
    if (!subscription || subscription.configurationVersion !== catalogueVersion || !['PENDING_PAYMENT'].includes(subscription.status)) {
      throw conflict('SUBSCRIPTION_LOCKED', 'Save a pending subscription with the current configuration version first.')
    }
    const inFlight = await tx.paymentAttempt.findFirst({ where: { subscriptionId: subscription.id, status: { in: ['PENDING', 'CONFIRMED'] } }, select: { id: true } })
    if (inFlight) throw conflict('PAYMENT_IN_PROGRESS', 'Check the existing payment before changing your configuration.')
    const catalogue = configurationCatalogue()
    if (body.action === 'configure') {
      // The real frontend nests selections under configuration.
      const draft = body.configuration ?? { planCode: body.planCode, billingCycle: body.billingCycle, moduleAddons: body.moduleAddons, capacity: body.capacity }
      if (draft?.planCode !== subscription.plan.code || draft.billingCycle !== subscription.billingCycle) {
        throw conflict('QUOTE_CONFIRMATION_REQUIRED', 'Save the matching plan and billing cycle first.')
      }
      const arrangement = subscription.arrangement === 'TRIAL_PENDING' ? 'ENTERPRISE_TRIAL' : 'PAID'
      const quote = makeQuote(draft, arrangement, catalogue)
      const row = await tx.subscriptionConfiguration.upsert({ where: { organisationId },
        create: { organisationId, stage: 'REVIEW', draft, quote }, update: { stage: 'REVIEW', draft, quote, acceptedAt: null } })
      return { configuration: row }
    }
    const row = await tx.subscriptionConfiguration.findUnique({ where: { organisationId } })
    if (!row?.quote || body.accepted !== true || body.quoteId !== row.quote.id || body.termsVersion !== row.quote.termsVersion) {
      throw conflict('QUOTE_CONFIRMATION_REQUIRED', 'Accept the current quote and terms.')
    }
    assertConfirmedQuote({ ...row, stage: 'PAYMENT', acceptedAt: new Date() }, {
      configurationQuoteId: body.quoteId, planCode: row.draft.planCode, billingCycle: row.draft.billingCycle, arrangement: row.quote.arrangement,
    }, catalogue)
    return { configuration: await tx.subscriptionConfiguration.update({ where: { organisationId }, data: { stage: 'PAYMENT', acceptedAt: row.acceptedAt ?? new Date() } }) }
  })
}
