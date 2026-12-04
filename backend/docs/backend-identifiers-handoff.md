# Backend-owned identifiers

## Implemented

Migration `20261203000000_backend_identifiers` is transactional and additive. Existing primary keys and foreign keys are preserved. Every existing surrogate `id` column now has a database UUIDv7 default for NEW rows; shared/composite keys retain their current meaning. UUIDv7 uses a millisecond timestamp, RFC version/variant bits and random remaining bits; strict within-millisecond ordering is not promised.

Database insert triggers assign and persist:

- Account.publicId: ACC-XXXXXXXX
- Organisation.publicId: ORG-XXXXXXXX
- Organisation.tenantId: TNT-XXXXXXXX
- OrganisationMembership.publicId: MBR-XXXXXXXX
- BusinessLocation.publicId: BRN-NNNN for BRANCH or legacy null type only
- PosRegister.publicId: REG-NNNN

There is no separate Tenant entity in the current application. An organisation is the existing isolation boundary; tenantId is its immutable public tenant label, NOT a replacement for organisationId in queries or authorization.

X is an uppercase letter/digit. Random IDs use rejection sampling of cryptographic PostgreSQL UUID randomness, an insert-on-conflict reservation loop and unique indexes. Reservations are not deleted when a record is deleted. Eight characters are labels, NOT secrets or authorization tokens.

Sequences start at 1 independently per organisation and prefix. Atomic counter upsert serializes allocations, including separate workers. Allocation and owning record insert are in the same transaction; rollback rolls back the counter. Committed record deletion does not rewind it. Width overflow fails rather than truncating/reusing a value. Resource tenant moves, branch/non-branch type conversion and public-ID changes are rejected. Existing resource name edits remain supported. Warehouses have no approved prefix and receive no invented code.

Departments (DPT-NNNN), teams (TEM-NNNN), and employees (EMP-NNNNNN) are supported by the backend-only `allocateScopedIdentifier(tx, organisationId, kind)` service. Their domain models and creation endpoints DO NOT EXIST in this repository, so no fictional employee/department/team CRUD has been added. Future handlers must call this allocator inside their authorized, entitlement-checked record-creation transaction. Branch/register creation already allocates through database triggers; do NOT call the allocator again in those handlers.

## API compatibility

Existing internal `id`, organisationId, accountId, payment references and route parameters are unchanged. Public IDs are additive API fields, not accepted as route IDs or used for authorization:

- Session/login account projection: publicId.
- Session/login membership projection: publicId, organisationPublicId, tenantId.
- Organisation registration/replay: publicId, tenantId; membership.publicId.
- Workspace organisation: publicId, tenantId.
- Resource creation: publicId.
- Member creation/replay: publicId.

No frontend generator or frontend code change. No unauthenticated ID-allocation endpoint. Supabase PUBLIC/anon/authenticated execute rights on internal functions are explicitly revoked; allocator tables have RLS enabled and no browser policy. The privileged backend migration/runtime database role owns these objects in the current deployment model. A separate restricted runtime role would need explicit backend-only grants before rollout.

## Release and evidence

- Full isolated PGlite suite: 281/281 passed, including migration replay and a populated legacy-data migration test verifying original keys/relationships and sequence continuation.
- New tests cover persisted random labels/UUIDv7, 500 generated random labels, per-organisation/per-type sequencing, concurrent allocation requests, deletion, rollback, overflow, caller-supplied labels, immutable labels and tenant/type moves.
- Concurrency requests in PGlite run through its single-connection test transport; multi-connection real PostgreSQL stress for THIS batch is not claimed.
- Targeted lint and git diff whitespace checks pass. No live payment/provider calls or production database changes were made for this batch.
- Production Vercel migration hook applies this migration after merge, before Prisma generation/build promotion. Verify migration success in Vercel logs; do not manually rerun SQL or rewrite existing primary keys.
- Sequence maximum: 9,999 per organisation/type (999,999 employees). Expanding approved widths is a later explicit format decision.
