// Opt-in production deployment job. Never runs in previews or via a public route.
import { pathToFileURL } from 'node:url'

async function loadBackend() {
  const [{ inviteAdministrator }, { prisma }] = await Promise.all([
    import('../src/modules/platform/platform.service.js'),
    import('../src/config/database.js'),
  ])
  return { invite: inviteAdministrator, disconnect: () => prisma.$disconnect() }
}

export async function deployPlatformAdmin({ environment = process.env, load = loadBackend, log = console.log } = {}) {
  if (environment.VERCEL_ENV !== 'production') {
    log('Platform bootstrap skipped outside Vercel production.')
    return 'SKIPPED'
  }
  const email = environment.PLATFORM_INITIAL_SUPER_ADMIN_EMAIL?.trim()
  const confirmation = environment.PLATFORM_BOOTSTRAP_CONFIRM
  if (!email && !confirmation) {
    log('Platform bootstrap not requested; skipping.')
    return 'SKIPPED'
  }
  if (!email || confirmation !== 'INVITE_INITIAL_SUPER_ADMIN') {
    throw new Error('Production bootstrap requires PLATFORM_INITIAL_SUPER_ADMIN_EMAIL and PLATFORM_BOOTSTRAP_CONFIRM=INVITE_INITIAL_SUPER_ADMIN together.')
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw new Error('Invalid initial administrator email.')
  // Import only after production + explicit owner opt-in; no DB access on skip paths.
  const backend = await load()
  try {
    const administrator = await backend.invite(null, email, 'SUPER_ADMIN', true)
    // Never print link tokens, OTPs, email credentials or database URLs.
    log(`Initial Super Admin invitation accepted by email provider. Admin ID: ${administrator.adminId}. Check the approved inbox promptly; OTP expires in 10 minutes.`)
    return 'INVITED'
  } catch (error) {
    if (error.code === 'BOOTSTRAP_CLOSED') {
      // The service checks this under the shared lifecycle lock. Parallel builds
      // and future redeployments must never create/resend/promote another admin.
      log('Platform bootstrap closed: an administrator assignment already exists. No invitation sent and no account changed. Remove the bootstrap variables after confirming activation.')
      return 'CLOSED'
    }
    // Preserve a stable operational code, not provider/network/credential payloads.
    // eslint-disable-next-line preserve-caught-error -- Provider causes may contain credentials; do not log them in public build output.
    throw new Error(`Platform bootstrap failed (${error.code ?? 'UNEXPECTED_ERROR'}). No automatic bypass; inspect approved configuration and administrator state.`)
  } finally {
    await backend.disconnect()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await deployPlatformAdmin()
}
