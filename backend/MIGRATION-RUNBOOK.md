# Production migration runbook — STOXA

The existing production database is retained. Never run migrate reset, db push, migrate dev, or an automatic baseline against production. Do not copy production credentials into GitHub, chat, logs, preview deployments or artifacts.

## Read-only preflight
From the reviewed feature commit, in backend/ with securely injected production DATABASE_URL (direct or supported session-mode migration connection), run:
```sh
npm ci
node scripts/migration-preflight.mjs
```
It reports aggregate record counts, pending migration names and failed/modified/unknown history. Stop on a nonzero exit. It does not migrate anything. Verify the target via the provider dashboard, and obtain a recoverable provider snapshot or encrypted PostgreSQL backup with a tested restore procedure. Do not apply changes until the backup and target are confirmed.

## Controlled schema upgrade and rollout
Validate the populated-database rehearsal and CI on the reviewed commit. Coordinate a maintenance window: the admin ID migration takes exclusive locks. The production deployment already invokes Prisma migrate deploy before publishing code; inspect its migration logs, do not run a competing migration. Alternatively, an authorized operator runs the following against the same database immediately before the compatible backend rollout:
```sh
npx --no-install prisma migrate deploy
npx --no-install prisma generate
node scripts/migration-preflight.mjs
```
Expected: no pending, failed, modified or unknown migrations. Compare stable record counts/identities with the preflight. Keep the database backed up and the old binary data intact. Do not deploy the old profile-writing code after switching to R2 references: it cannot manage those references. Roll forward using the compatible backend or use a reviewed recovery procedure.

## R2 data migration
Only after the compatible backend is live and the existing production credentials are securely injected (`R2_PRIVATE_BUCKET=stoxa`):
```sh
node scripts/check-r2-connection.mjs --verify --confirm-production
node scripts/migrate-profile-photos-r2.mjs
node scripts/migrate-profile-photos-r2.mjs --apply --backup-confirmed --compatible-backend-deployed --confirm-production
node scripts/migrate-profile-photos-r2.mjs --verify-only --confirm-production
```
The default run counts legacy photo rows without writes. Apply rechecks the R2 connection, copies one immutable object per row, verifies SHA-256, conditionally commits the reference and retains the original bytes. Verification checks both profile types; pending or failed rows cause a nonzero exit. Repeat safely if a concurrent profile update wins. Confirm real organisation and platform test-account upload/read/replace/remove operations, not customer files.

## Cleanup and final verification
Leave STORAGE_CLEANUP_ENABLED and DOCUMENT_STORAGE_ENABLED false until live verification, migration, cron authentication and security review succeed. Verify CRON_SECRET is configured as a strong secret before enabling cleanup. Never delete legacy photo binaries as part of this migration. Enable cleanup only when the verified compatible deployment is running. Inspect bounded worker counts and audit logs; test cleanup on synthetic objects. Retain the backup according to the recovery policy.
Native transition: the legacy Expo prototype stays in the repository until Capacitor Android/iOS compilation and real-device acceptance pass. No user data or application IDs are reset.
