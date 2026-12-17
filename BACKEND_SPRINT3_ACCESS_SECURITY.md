# STOXA — Sprint 3: Access & Security Backend Implementation

**Status:** To do  
**Scope:** Backend API modules, database schema, middleware, and route mounting  
**Repository:** https://github.com/noircess-tech/stoxa.git  
**Frontend:** Already wired — access and security routes render in the workspace (see `BACKEND_SPRINT3_ACCESS_SECURITY.md` context: frontend commits `e0c7fc2`, `e0d1ba7` pushed to `main`)

---

## 1. Overview

Sprint 3 delivers two modules:

| Module | Responsibility |
|--------|---------------|
| **Access Module** | Organisational structure: departments, business units, modules, roles, permissions, users |
| **Security Module** | Authentication security: MFA (TOTP), recovery codes, session management, security policies |

The frontend already calls these endpoints:
- `GET/POST /api/organisations/:orgId/access/users`
- `GET/POST /api/organisations/:orgId/access/departments`
- `GET/POST /api/organisations/:orgId/access/business-units`
- `GET/POST /api/organisations/:orgId/access/roles`
- `GET/POST /api/organisations/:orgId/access/permissions`
- `GET/POST /api/organisations/:orgId/access/modules`
- `GET/POST /api/security/...` (MFA enrolment, TOTP, recovery, policies)
- `GET/POST /api/auth/organisation/sessions` ✅ already exists

All access and security API routes are **missing** on the backend.

---

## 2. Database Schema — Prisma (`backend/prisma/schema.prisma`)

### New models to add

```prisma
/// -------------------------------------------------------
/// ACCESS MODULE
/// -------------------------------------------------------

model OrganisationDepartment {
  id          String   @id @default(dbgenerated("stoxa_uuid_v7()"))
  organisationId String
  publicId    String   @unique @default(dbgenerated())
  name        String
  code        String
  description String?
  parentId    String?
  headId      String? // accountId of department head
  status      String   @default("ACTIVE") // ACTIVE, INACTIVE
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  organisation Organisation @relation(fields: [organisationId], references: [id], onDelete: Cascade)
  parent      OrganisationDepartment? @relation("DepartmentHierarchy", fields: [parentId], references: [id])
  children    OrganisationDepartment[] @relation("DepartmentHierarchy")
  head        Account? @relation("DepartmentHead")
  users       OrganisationUserDepartment[]
  moduleAssignments OrganisationModuleAssignment[]?

  @@unique([organisationId, code])
  @@index([organisationId, status])
  @@index([parentId])
}

model OrganisationBusinessUnit {
  id          String   @id @default(dbgenerated("stoxa_uuid_v7()"))
  organisationId String
  publicId    String   @unique @default(dbgenerated())
  name        String
  code        String
  description String?
  departmentId String? // optional association
  managerId   String? // accountId of unit manager
  status      String   @default("ACTIVE")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  organisation Organisation @relation(fields: [organisationId], references: [id], onDelete: Cascade)
  department  OrganisationDepartment? @relation(fields: [departmentId], references: [id])
  manager     Account? @relation("BusinessUnitManager")
  users       OrganisationUserBusinessUnit[]
  moduleAssignments OrganisationModuleAssignment[]?

  @@unique([organisationId, code])
  @@index([organisationId, status])
  @@index([departmentId])
}

model OrganisationRole {
  id          String   @id @default(dbgenerated("stoxa_uuid_v7()"))
  organisationId String
  publicId    String   @unique @default(dbgenerated())
  name        String
  code        String
  description String?
  dataScope   String   @default("OWN") // OWN, ASSIGNED, BUSINESS_UNIT, DEPARTMENT, ORGANISATION
  status      String   @default("ACTIVE")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  organisation Organisation @relation(fields: [organisationId], references: [id], onDelete: Cascade)
  modules     RoleModule[]
  permissions RolePermission[]
  users       UserRole[]

  @@unique([organisationId, code])
  @@index([organisationId, status])
}

model SystemPermission {
  id          String   @id @default(dbgenerated("stoxa_uuid_v7()"))
  code        String   @unique // e.g. FINANCE.INVOICES.RECORD.CREATE
  module      String
  subModule   String
  resource    String
  action      String
  description String?
  createdAt   DateTime @default(now())

  roles       RolePermission[]

  @@index([module, subModule, resource, action])
}

model RoleModule {
  id          String   @id @default(dbgenerated("stoxa_uuid_v7()"))
  roleId      String
  moduleCode  String
  createdAt   DateTime @default(now())

  role        OrganisationRole @relation(fields: [roleId], references: [id], onDelete: Cascade)

  @@unique([roleId, moduleCode])
}

model RolePermission {
  id          String   @id @default(dbgenerated("stoxa_uuid_v7()"))
  roleId      String
  permissionId String
  scope       String? // organisational/data scope override
  createdAt   DateTime @default(now())

  role        OrganisationRole @relation(fields: [roleId], references: [id], onDelete: Cascade)
  permission  SystemPermission @relation(fields: [permissionId], references: [id], onDelete: Cascade)

  @@unique([roleId, permissionId])
}

model OrganisationUserDepartment {
  organisationId String
  userId         String // accountId
  departmentId   String
  createdAt      DateTime @default(now())

  organisation Organisation @relation(fields: [organisationId], references: [id], onDelete: Cascade)
  user         Account @relation(fields: [userId], references: [id], onDelete: Cascade)
  department   OrganisationDepartment @relation(fields: [departmentId], references: [id], onDelete: Cascade)

  @@id([organisationId, userId, departmentId])
}

model OrganisationUserBusinessUnit {
  organisationId String
  userId         String // accountId
  businessUnitId String
  createdAt      DateTime @default(now())

  organisation Organisation @relation(fields: [organisationId], references: [id], onDelete: Cascade)
  user         Account @relation(fields: [userId], references: [id], onDelete: Cascade)
  businessUnit OrganisationBusinessUnit @relation(fields: [businessUnitId], references: [id], onDelete: Cascade)

  @@id([organisationId, userId, businessUnitId])
}

model UserRole {
  id          String   @id @default(dbgenerated("stoxa_uuid_v7()"))
  organisationId String
  userId      String // accountId
  roleId      String
  createdAt   DateTime @default(now())

  organisation Organisation @relation(fields: [organisationId], references: [id], onDelete: Cascade)
  user        Account @relation(fields: [userId], references: [id], onDelete: Cascade)
  role        OrganisationRole @relation(fields: [roleId], references: [id], onDelete: Cascade)

  @@unique([organisationId, userId, roleId])
}

model OrganisationModuleAssignment {
  id          String   @id @default(dbgenerated("stoxa_uuid_v7()"))
  organisationId String
  moduleCode  String
  level       String   @default("ORGANISATION") // ORGANISATION, DEPARTMENT, BUSINESS_UNIT
  scopeId     String? // departmentId or businessUnitId when level < ORGANISATION
  createdAt   DateTime @default(now())

  organisation Organisation @relation(fields: [organisationId], references: [id], onDelete: Cascade)

  @@unique([organisationId, moduleCode, level, scopeId])
}

/// -------------------------------------------------------
/// SECURITY MODULE
/// -------------------------------------------------------

model OrganisationSecurityPolicy {
  id          String   @id @default(dbgenerated("stoxa_uuid_v7()"))
  organisationId String
  mfaRequired Boolean  @default(false)
  mfaScope    String   @default("ALL") // ALL, ADMINS_ONLY, OPTIONAL
  sessionTtlMinutes Int  @default(480)
  inactiveTtlMinutes Int @default(30)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  organisation Organisation @relation(fields: [organisationId], references: [id], onDelete: Cascade)

  @@unique([organisationId])
}

model MfaVerificationChallenge {
  id          String   @id @default(dbgenerated("stoxa_uuid_v7()"))
  accountId   String
  purpose     String   @default("ENROLLMENT") // ENROLLMENT, VERIFICATION, RESET
  codeHash    String?
  secret      String? // encrypted TOTP secret
  qrCodeUrl   String?
  attempts    Int      @default(0)
  expiresAt   DateTime
  consumedAt  DateTime?
  invalidatedAt DateTime?
  createdAt   DateTime @default(now())

  account Account @relation(fields: [accountId], references: [id], onDelete: Cascade)

  @@index([accountId, purpose, expiresAt])
}

model MFARecoveryCode {
  id         String   @id @default(dbgenerated("stoxa_uuid_v7()"))
  accountId  String
  codeHash   String
  consumedAt DateTime?
  createdAt  DateTime @default(now())

  account Account @relation(fields: [accountId], references: [id], onDelete: Cascade)

  @@index([accountId, consumedAt])
}
```

### Relations to add to existing models

On `Account`:
```prisma
departments    OrganisationUserDepartment[]
businessUnits  OrganisationUserBusinessUnit[]
userRoles      UserRole[]
```

### Migration files to create

Create one migration per logical group:

1. `20261215000000_access_module` — departments, business units, roles, permissions, role-module, role-permission, user-role, module assignment, user-department, user-business-unit
2. `20261215000001_security_module` — security policy, MFA challenge, MFA recovery code
3. `20261215000002_access_relations` — add relation fields to `Account`

Run: `npx prisma migrate dev --name <name>` then `npx prisma generate`

---

## 3. Access Module Backend — `backend/src/modules/access/`

Directory structure (create all files):

```
backend/src/modules/access/
├── access.routes.js              # mounts all submodule routers
├── middleware/
│   ├── requireOrganisation.js
│   ├── requireModuleEntitlement.js
│   ├── requireModuleAccess.js
│   ├── requirePermission.js
│   ├── requireDataScope.js
│   └── validateOrganisationScope.js
├── services/
│   ├── accessResolution.service.js
│   ├── accessAssignment.service.js
│   ├── moduleVisibility.service.js
│   └── accessAudit.service.js
├── utils/
│   ├── permissionEvaluator.js
│   └── accessConstants.js
├── users/
│   ├── user.controller.js
│   ├── user.service.js
│   ├── user.repository.js
│   ├── user.routes.js
│   └── user.validation.js
├── departments/
│   ├── department.controller.js
│   ├── department.service.js
│   ├── department.repository.js
│   ├── department.routes.js
│   └── department.validation.js
├── business-units/
│   ├── businessUnit.controller.js
│   ├── businessUnit.service.js
│   ├── businessUnit.repository.js
│   ├── businessUnit.routes.js
│   └── businessUnit.validation.js
├── roles/
│   ├── role.controller.js
│   ├── role.service.js
│   ├── role.repository.js
│   ├── role.routes.js
│   └── role.validation.js
├── permissions/
│   ├── permission.controller.js
│   ├── permission.service.js
│   ├── permission.repository.js
│   ├── permission.routes.js
│   └── permission.validation.js
└── modules/
    ├── moduleAccess.controller.js
    ├── moduleAccess.service.js
    ├── moduleAccess.repository.js
    ├── moduleAccess.routes.js
    └── moduleAccess.validation.js
```

### Endpoints the frontend expects (`frontend/src/modules/access/services/*.js`)

**Users** — `base = /api/organisations/:orgId/access/users`
| Method | Path | Body | Description |
|--------|------|------|-------------|
| GET | `/users` | — | list users |
| GET | `/users/:id` | — | get user |
| POST | `/users` | {invite payload} | invite user |
| POST | `/users/:id` | {update payload} | update user |
| POST | `/users/:id/status` | {status} | activate/deactivate/suspend |
| POST | `/users/:id/remove` | — | remove user |

**Departments** — `base = /api/organisations/:orgId/access/departments`
| Method | Path | Description |
|--------|------|-------------|
| GET | `/departments` | list |
| GET | `/departments/:id` | get |
| POST | `/departments` | create |
| POST | `/departments/:id` | update |
| POST | `/departments/:id/remove` | delete |

**Business Units** — `base = /api/organisations/:orgId/access/business-units`
Same CRUD pattern as departments.

**Roles** — `base = /api/organisations/:orgId/access/roles`
Same CRUD pattern.

**Permissions** — `base = /api/organisations/:orgId/access/permissions`
| Method | Path | Description |
|--------|------|-------------|
| GET | `/permissions` | list catalogue |
| GET | `/permissions/effective/:userId` | effective permissions for user |
| POST | `/permissions/assign` | assign permissions to role |

**Modules** — `base = /api/organisations/:orgId/access/modules`
| Method | Path | Description |
|--------|------|-------------|
| GET | `/modules` | list assignments |
| POST | `/modules` | assign module |
| POST | `/modules/:id/remove` | unassign module |

### Middleware responsibilities

| Middleware | Purpose |
|------------|---------|
| `requireOrganisation` | Establish and validate organisation context from request |
| `requireModuleEntitlement` | Confirm organisation has active subscription entitlement to requested module |
| `requireModuleAccess` | Check module is available within user's organisational scope |
| `requirePermission` | Verify user has the required action permission (C,R,U,D, etc.) |
| `requireDataScope` | Restrict access to authorised organisational and record-level boundaries |
| `validateOrganisationScope` | Prevent access to records belonging to another organisation |

### Service responsibilities

| Service | Purpose |
|---------|---------|
| `accessResolution.service.js` | Calculate effective access based on organisational assignments and roles |
| `accessAssignment.service.js` | Manage relationships between users, departments, units, modules and roles |
| `moduleVisibility.service.js` | Determine which modules are available to users and organisational scopes |
| `accessAudit.service.js` | Record relevant organisational access changes |

### Utils

| File | Purpose |
|------|---------|
| `permissionEvaluator.js` | Explicit permission aggregation and restriction policy; evaluate multiple roles |
| `accessConstants.js` | Permission action codes: C,R,U,D,I,E,UP,DN,SH,RP,SB,AP,RJ,RT,CA,AS,RA,AR,RS,CF,MG,EX,RC,AD,RV,DS,VF,TM,EN,RE,OV |

---

## 4. Security Module Backend — `backend/src/modules/security/`

Directory structure:

```
backend/src/modules/security/
├── security.routes.js            # mounts mfa, policies, sessions sub-routers
├── middleware/
│   ├── requireMFA.js
│   ├── requireVerifiedMFA.js
│   ├── validateSession.js
│   ├── requireActiveSession.js
│   ├── enforceSessionExpiry.js
│   └── requireSecurityPermission.js
├── services/
│   ├── securityAudit.service.js
│   ├── mfaChallenge.service.js
│   └── sessionInvalidation.service.js
├── utils/
│   ├── totp.js
│   ├── recoveryCodes.js
│   ├── sessionConstants.js
│   └── securityConstants.js
├── mfa/
│   ├── mfa.controller.js
│   ├── mfa.service.js
│   ├── mfa.repository.js
│   ├── mfa.routes.js
│   ├── mfa.validation.js
│   └── mfa.crypto.js
├── policies/
│   ├── securityPolicy.controller.js
│   ├── securityPolicy.service.js
│   └── securityPolicy.repository.js
└── sessions/                     # already partially exists under authentication/
    ├── session.controller.js     # ✅ exists
    ├── session.service.js        # ✅ exists
    ├── session.repository.js     # ✅ exists
    ├── session.routes.js         # ✅ exists (mounted under /api/auth/organisation)
    └── token.service.js          # ⚠️ empty (0 bytes)
```

### MFA endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/security/mfa/status` | MFA enrolment status |
| POST | `/api/security/mfa/enroll` | begin enrolment (generate secret + QR) |
| POST | `/api/security/mfa/verify` | verify TOTP code and activate |
| POST | `/api/security/mfa/disable` | disable MFA |
| POST | `/api/security/mfa/recovery` | regenerate recovery codes |
| GET | `/api/security/mfa/policy` | organisation MFA policy |
| POST | `/api/security/mfa/policy` | configure organisation MFA policy |

### Security enforcement requirements (from Sprint 3 spec)

| Requirement | Implementation |
|-------------|---------------|
| Secret Protection | TOTP secrets encrypted at rest; never returned in API responses after enrolment |
| Challenge Expiration | MFA verification challenges have limited validity period |
| Replay Protection | Accepted TOTP codes not reusable within verification window |
| Rate Limiting | Verification attempts restricted to prevent brute-force |
| Recovery Code Protection | Stored as hashes; invalidated after successful use |
| MFA Reset Protection | Requires identity verification and admin authorisation |
| Secure Session Credentials | HttpOnly secure cookies |
| Session Validation | Protected requests validate session status |
| Session Expiration | Absolute and inactivity-based |
| Immediate Revocation | Revoked sessions unusable for subsequent requests |
| Session Rotation | Credentials rotated after authentication and security events |
| Session Fixation Protection | Do not continue using untrusted pre-auth session ID |
| Auditability | Session create/expire/revoke generate security audit events |

---

## 5. Route Mounting — `backend/src/app.js`

Add imports and mounts:

```js
import accessRoutes from './modules/access/access.routes.js'
import securityRoutes from './modules/security/security.routes.js'

// After existing organisation mount:
app.use('/api/organisations', organisationRoutes)
app.use('/api/organisations/:orgId/access', accessRoutes)   // NEW
app.use('/api/security', securityRoutes)                      // NEW
```

---

## 6. Authentication Flow Integration

MFA inserts into the existing login flow:

1. Primary authentication (credentials validated)
2. MFA policy evaluation — is MFA required for this user/org?
3. If required: generate temporary MFA challenge; return `mfa_required` response
4. Client submits TOTP code or recovery code
5. Verify code; if valid: mark MFA verified for this auth attempt
6. Session creation (existing `/api/auth/organisation/session` flow)
7. Workspace access redirect

---

## 7. What Already Exists (do not rebuild)

| Item | Location | Status |
|------|----------|--------|
| Session list | `backend/src/modules/sessions/session.controller.js` `list` | ✅ |
| Session revoke | `backend/src/modules/sessions/session.controller.js` `revoke` | ✅ |
| Session refresh | `backend/src/modules/sessions/session.controller.js` `refresh` | ✅ |
| Sign out | `backend/src/modules/sessions/session.controller.js` `signOut` | ✅ |
| Session routes | `backend/src/modules/sessions/session.routes.js` | ✅ (mounted under `/api/auth/organisation`) |
| Prisma `Account`, `Session`, `MfaFactor`, `MfaRecoveryCode` | `backend/prisma/schema.prisma` | ✅ |
| Prisma `Organisation`, `OrganisationMembership` | `backend/prisma/schema.prisma` | ✅ |
| Prisma `AuditEvent` | `backend/prisma/schema.prisma` | ✅ |
| Prisma `OrganisationModuleConfiguration` | `backend/prisma/schema.prisma` | ✅ |
| Auth routes (login, signup, verify) | `backend/src/modules/authentication/auth.routes.js` | ✅ |
| Middleware (`authenticate`, `csrfProtection`, `rateLimiter`, `validate`, `errorHandler`) | `backend/src/middleware/` | ✅ |

---

## 8. Definition of Done

- [ ] Prisma schema updated with access + security models
- [ ] Migration files created and applied
- [ ] `npx prisma generate` run successfully
- [ ] Access module: all 6 submodules with controller/service/repository/routes/validation
- [ ] Access middleware: requireOrganisation, requireModuleEntitlement, requireModuleAccess, requirePermission, requireDataScope, validateOrganisationScope
- [ ] Access services: accessResolution, accessAssignment, moduleVisibility, accessAudit
- [ ] Security module: MFA (enrolment, TOTP verify, disable, recovery), security policies
- [ ] Security middleware: requireMFA, requireVerifiedMFA, validateSession, requireActiveSession, enforceSessionExpiry, requireSecurityPermission
- [ ] Security services: securityAudit, mfaChallenge, sessionInvalidation
- [ ] Security utils: totp, recoveryCodes, sessionConstants, securityConstants
- [ ] Routes mounted in `backend/src/app.js` (`/api/organisations/:orgId/access`, `/api/security`)
- [ ] MFA integrated into login flow (between credential validation and session creation)
- [ ] Backend tests written for new endpoints
- [ ] Commits pushed to `main` on `https://github.com/noircess-tech/stoxa.git`

---

## 9. Frontend Context (already done)

These frontend commits are already on `main` and pushed:

- `e0c7fc2` — feat: add access and security applications to sandbox scope
- `e0d1ba7` — fix: allow system applications to bypass applicationIds gate

The frontend access and security pages will render, but API calls will return 404 until the backend modules above are implemented.