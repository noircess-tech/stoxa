/**
 * The end of the period being paid for.
 *
 * Import-free on purpose, so it is testable without the Prisma client — this is
 * the arithmetic that decides when a customer's access runs out, and getting it
 * wrong silently shortens or extends a paid subscription.
 *
 * Month-end behaviour is stated once: adding a month to January 31 lands on the
 * last day of February rather than rolling into March.
 */
export function addBillingPeriod(start, billingCycle) {
  const end = new Date(start)
  if (billingCycle === 'ANNUAL') {
    const month = end.getUTCMonth()
    end.setUTCFullYear(end.getUTCFullYear() + 1)
    if (end.getUTCMonth() !== month) end.setUTCDate(0)
    return end
  }

  const day = end.getDate()
  end.setMonth(end.getMonth() + 1)
  // If the day changed, the target month was shorter: clamp to its last day.
  if (end.getDate() !== day) end.setDate(0)
  return end
}
