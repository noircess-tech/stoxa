import { prisma } from '../../config/database.js'

/**
 * Both handlers are idempotent, and that is a requirement rather than a nicety.
 *
 * A visitor on a slow connection taps submit twice, or the browser retries, and
 * the same payload arrives twice. The client already reuses its submissionId
 * across retries of unchanged text, so treating a repeat as a fresh insert
 * would show the visitor an error or duplicate an enquiry in the inbox.
 *
 * Neither handler reports whether a given email or message was already present.
 * The response is the same for a first submission and a repeat, so these
 * endpoints cannot be used to test whether an address is on the waitlist.
 */
export async function submitContactMessage(details) {
  await prisma.contactMessage.upsert({
    where: { submissionId: details.submissionId },
    create: details,
    // A retry after a successful send must not overwrite the stored message
    // with a later edit, and nothing needs updating on a duplicate.
    update: {},
  })

  return { status: 'received' }
}

export async function joinWaitlist({ email }) {
  // Duplicate signup is expected and harmless. Skip the write entirely when the
  // address is already known rather than relying on the unique constraint,
  // which would raise an error that has to be suppressed.
  const existing = await prisma.waitlistSignup.findUnique({ where: { email }, select: { id: true } })
  if (!existing) {
    await prisma.waitlistSignup.create({ data: { email } }).catch(async (error) => {
      // Two concurrent requests for the same new address race here: both see no
      // row, then one insert wins. P2002 is that loser, and the address is on
      // the list either way, so it is success.
      if (error?.code === 'P2002') return
      throw error
    })
  }

  return { status: 'received' }
}
