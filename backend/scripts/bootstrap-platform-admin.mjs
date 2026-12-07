// Run only in a trusted deployment shell with production secrets loaded by the operator.
// No public bootstrap route, hardcoded identity, password or emailed credential logs.
import { inviteAdministrator } from '../src/modules/platform/platform.service.js'
import { prisma } from '../src/config/database.js'
try {
  const email = process.env.PLATFORM_INITIAL_SUPER_ADMIN_EMAIL
  if (!email || process.env.PLATFORM_BOOTSTRAP_CONFIRM !== 'INVITE_INITIAL_SUPER_ADMIN') throw new Error('Set PLATFORM_INITIAL_SUPER_ADMIN_EMAIL and PLATFORM_BOOTSTRAP_CONFIRM=INVITE_INITIAL_SUPER_ADMIN in a trusted deployment shell.')
  const administrator = await inviteAdministrator(null, email, 'SUPER_ADMIN', true)
  console.log(`Initial Super Admin invitation sent. Admin ID: ${administrator.adminId}. Complete activation from the invited inbox.`)
} finally { await prisma.$disconnect() }
