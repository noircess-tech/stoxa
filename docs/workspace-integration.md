# STOXA workspace integration

## Existing integration

STOXA restores the signed-in account and organisation membership from its session API. Workspace entry checks onboarding through `GET /api/organisations/:organisationId/onboarding` and loads the organisation and subscription through `GET /api/organisations/:organisationId/workspace`. The existing server middleware resolves the organisation membership before returning either response. Account uses the existing session list, termination, and sign-out flows.

The current workspace response supplies the organisation name and details, subscription status and module codes, and onboarding state. In this response format, active plan entitlements determine which read-only business application introductions appear. These introductions contain no operational records. Pinned applications and appearance settings are stored for the current user and organisation in this browser.

## Scope and resource contracts

The workspace can consume an optional `access` property on the existing workspace response. Supply this property once the server can resolve role, department, branch, and entitlement rules for the current member. Resolve membership from the authenticated session and the organisation in the route.

```ts
type WorkspaceAccess = {
  revision: string
  applicationIds: string[]
  branchName?: string
  departmentName?: string
  roleName?: string
  resources?: { work?: boolean; spaces?: boolean }
}
```

Use the application registry IDs in `applicationIds`. Compute the list from subscription entitlements and the member’s effective permissions. Change `revision` when the effective scope changes so the frontend can refresh the visible resource list. Expose only display context the member is authorised to see. The server should enforce the same rules on each application operation and resource request.

- `GET /api/organisations/:organisationId/workspace/work` should return work assigned to the current member, including tasks and approvals from authorised applications.
- `GET /api/organisations/:organisationId/workspace/spaces` should return spaces visible to that member under the organisation’s role, branch, department, and subscription rules.

Both endpoints can return `{ items: Array<{ id: string, title: string, description?: string, status?: string, category?: string, dueAt?: string, applicationId?: string }> }`. An empty result is `{ items: [] }`. The frontend only calls a resource endpoint when the workspace access response advertises it. It shows a loading state, an unavailable state for an unsupported or denied endpoint, and a retry for a transient error.

Add separate authorised APIs for work details, approvals, space membership, and space creation when those operations are ready. Define server-side checks for tenant ownership, plan limits, branch and department scope, action permissions, and CSRF for writes. Include operational application routes and decisions about role and scope changes before deploying business data in these views.

Cross-device preferences, editable account profile, in-session password and MFA management, and notification controls still need confirmed service contracts. Theme and pin preferences currently persist on the device. Universal search currently queries the authorised application registry and workspace destinations. Record, document and people search will require a server-filtered search endpoint with permission-checked detail routes. Notification badges will require a per-member unread count.

For cross-device preferences, expose authenticated read and write operations under `/api/organisations/:organisationId/workspace/preferences` with `{ theme, pinnedApplicationIds, revision }`. Scope writes to the authenticated membership, retain app order, and discard IDs the member cannot open. For notification summaries, the workspace can consume `notifications: { unreadCount, items: Array<{ id, title, description? }> }` from the existing workspace response once the server can filter notifications for the member.

Branch assignments, custom departments, role assignments and individual grants need tenant-scoped relationships to the membership. Space capabilities need explicit entitlements and membership records so limits and permission checks can be evaluated before a space is created or changed. There are no published Space limits in the current subscription catalogue.

## Industry coverage and photography

The directory follows the registration industry list. Wholesale and Distribution are shown separately within the registered “Wholesale and distribution” category. Logistics represents “Transport and logistics”. Additional proposed verticals such as automotive, pharmaceuticals, and construction need product-scope confirmation before they get their own entries.

The showcase uses locally served, responsive copies of the following photographs under the [Pexels License](https://www.pexels.com/license/).

- Retail. [Grocery Store](https://www.pexels.com/photo/grocery-store-264636/).
- Wholesale. [Aisle of a Huge Store](https://www.pexels.com/photo/aisle-of-a-huge-store-24862481/).
- Distribution. [Workers Walking Along Aisle in Warehouse](https://www.pexels.com/photo/workers-walking-along-aisle-in-warehouse-4487383/).
- Logistics. [Industrial Transportation Truck in Loading Bay](https://www.pexels.com/photo/industrial-transportation-truck-in-loading-bay-37389217/).
- Manufacturing. [Industrial Factory with Modern CNC Machines](https://www.pexels.com/photo/industrial-factory-with-modern-cnc-machines-37561815/).
- Hospitality. [Luxury Reception in Hotel](https://www.pexels.com/photo/luxury-reception-in-hotel-5157828/).
- Professional services. [Businessmen in a Meeting](https://www.pexels.com/photo/businessmen-in-a-meeting-6814344/).
- Agriculture. [Rows of Lush Lettuce Beds in a Greenhouse](https://www.pexels.com/photo/rows-of-lush-lettuce-beds-in-a-greenhouse-16511757/).
- Healthcare. [Empty Doctors Office](https://www.pexels.com/photo/empty-doctors-office-12454146/).
- Education. [Empty Classroom with Large Windows and Desks](https://www.pexels.com/photo/empty-classroom-with-large-windows-and-desks-35656174/).
- Technology. [Modern Computer Placed near Server Racks](https://www.pexels.com/photo/modern-computer-placed-near-server-racks-5092815/).
