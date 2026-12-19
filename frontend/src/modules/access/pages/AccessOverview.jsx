import PageHeader from '../../workspace/components/PageHeader.jsx'
import Button from '../../../components/ui/Button.jsx'
import AccessBreadcrumbs from '../components/layout/AccessBreadcrumbs.jsx'
import AccessOverviewCard from '../components/shared/AccessOverviewCard.jsx'
import ApplicationsGrid from '../components/shared/ApplicationsGrid.jsx'
import { useUsers } from '../hooks/useUsers.js'
import { useDepartments } from '../hooks/useDepartments.js'
import { useBusinessUnits } from '../hooks/useBusinessUnits.js'
import { useRoles } from '../hooks/useRoles.js'
import { useModuleAssignments } from '../hooks/useModuleAssignments.js'

const PENDING_STATUSES = new Set([
  'INVITED',
  'PENDING',
  'OTP_VERIFIED',
  'PROFILE_PENDING',
  'PASSWORD_PENDING',
  'SECURITY_PENDING',
])

function countFor(resource) {
  if (resource.loading && !resource.data) return '—'
  if (resource.error && !resource.data) return '—'
  const total = resource.data?.total ?? resource.data?.count
  if (typeof total === 'number') return total
  return resource.items.length
}

function pendingInvitationsCount(usersResource) {
  if (usersResource.loading && !usersResource.data) return '—'
  if (usersResource.error && !usersResource.data) return '—'
  const summaryCount =
    usersResource.data?.pendingInvitations ??
    usersResource.data?.summary?.pendingInvitations
  if (typeof summaryCount === 'number') return summaryCount
  return usersResource.items.filter(user => {
    const status = String(
      user.invitationStatus || user.membershipStatus || user.status || ''
    ).toUpperCase()
    return PENDING_STATUSES.has(status)
  }).length
}

export default function AccessOverview({ basePath = '' }) {
  const users = useUsers()
  const departments = useDepartments()
  const businessUnits = useBusinessUnits()
  const roles = useRoles()
  const modules = useModuleAssignments()

  const resources = [users, departments, businessUnits, roles, modules]
  const anyLoading = resources.some(r => r.loading && !r.data)
  const anyError = resources.some(r => r.error && !r.data)
  const retryAll = () => resources.forEach(r => r.refresh())
  const workspaceHomePath = basePath ? basePath.replace(/\/access\/?$/, '') || '..' : '..'

  const metrics = [
    { label: 'Users', value: countFor(users) },
    { label: 'Departments', value: countFor(departments) },
    { label: 'Business Units', value: countFor(businessUnits) },
    { label: 'Pending Invitations', value: pendingInvitationsCount(users) },
    { label: 'Roles', value: countFor(roles) },
    { label: 'Assigned Modules', value: countFor(modules) },
  ]

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <AccessBreadcrumbs
          items={[
            { label: 'Workspace', to: workspaceHomePath },
            { label: 'Access' },
          ]}
        />
        <PageHeader
          icon="lock"
          title="Access"
          description="Manage your organisation structure, module availability, roles, permissions, and users."
        >
          <div className="flex flex-wrap gap-2.5">
            <Button variant="outline" to={`${basePath ? `${basePath}/audit-logs` : 'audit-logs'}`}>
              Audit logs
            </Button>
            <Button variant="outline" to={`${basePath ? `${basePath}/security` : 'security'}`}>
              Security
            </Button>
          </div>
        </PageHeader>
      </div>

      <AccessOverviewCard
        title="Overview"
        metrics={metrics}
        loading={anyLoading}
        loadingLabel="Loading access metrics…"
        error={anyError ? 'Some access metrics could not be loaded from the backend service.' : ''}
        onRetry={retryAll}
      />

      <ApplicationsGrid basePath={basePath} />
    </div>
  )
}
