// Pure access/billing projection. Expiry is enforced on reads, not merely by a cron job.
export function subscriptionView(subscription, { now = new Date(), owner = false } = {}) {
  if (!subscription) return null
  const trial = subscription.arrangement === 'ENTERPRISE_TRIAL'
  const end = trial ? subscription.trialEndsAt : subscription.currentPeriodEnd
  const expired = end != null && new Date(end).getTime() <= now.getTime()
  const active = ['ACTIVE', 'ACTIVE_TRIAL'].includes(subscription.status) && !expired &&
    (!trial || subscription.status === 'ACTIVE_TRIAL' && Boolean(subscription.trialEndsAt) && !subscription.trialCancelledAt)
  const entitlements = subscription.effectiveEntitlements
  return {
    planName: subscription.plan.name,
    arrangement: subscription.arrangement,
    status: expired && ['ACTIVE', 'ACTIVE_TRIAL'].includes(subscription.status) ? 'EXPIRED' : subscription.status,
    billingCycle: subscription.billingCycle,
    accessGranted: active,
    includedUsers: entitlements?.capacity?.users ?? subscription.plan.includedUsers,
    moduleCodes: active ? entitlements?.moduleCodes ?? subscription.plan.moduleCodes : [],
    capacity: active ? entitlements?.capacity ?? null : null,
    currentAmountMinor: trial ? 0 : subscription.recurringAmountMinor ?? null,
    upcomingAmountMinor: subscription.renewalCancelledAt ? null : subscription.recurringAmountMinor ?? null,
    nextBillingAt: subscription.renewalCancelledAt ? null : end?.toISOString?.() ?? null,
    // Automatic charging is not enabled merely by storing consent.
    autoRenewal: false,
    trial: trial ? { startAt: subscription.currentPeriodStart?.toISOString() ?? null,
      expiresAt: subscription.trialEndsAt?.toISOString() ?? null, discountBps: 10000 } : null,
    refundStatus: null,
    actions: owner && trial && active ? ['CANCEL_TRIAL', ...(!subscription.renewalCancelledAt ? ['CANCEL_RENEWAL'] : [])] : [],
  }
}
