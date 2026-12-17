import PageHeader from '../../../workspace/components/PageHeader.jsx'
import Button from '../../../../components/ui/Button.jsx'
import ApplicationsGrid from '../components/shared/ApplicationsGrid.jsx'
import { useUsers } from '../hooks/useUsers.js'
import { useDepartments } from '../hooks/useDepartments.js'
import { useBusinessUnits } from '../hooks/useBusinessUnits.js'
import { useRoles } from '../hooks/useRoles.js'
import { useModuleAssignments } from '../hooks/useModuleAssignments.js'

const PENDING_STATUSES = new Set(['INVITED', 'PENDING', 'OTP_VERIFIED', 'PROFILE_PENDING', 'PASSWORD_PENDING', 'SECURITY_PENDING'])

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
      <PageHeader
        icon="lock"
        title="Access"
        description="Manage your organisation structure, module availability, roles, permissions, and users."
      />

      <section
        aria-labelledby="access-overview-heading"
        className="workspace-frame rounded-panel p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="access-overview-heading" className="text-lg font-semibold tracking-tight text-heading">
            Overview
          </h2>
          {anyLoading && (
            <span className="text-xs text-body" role="status">
              Loading access metrics…
            </span>
          )}
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[var(--workspace-divider)] pt-4 sm:grid-cols-3 lg:grid-cols-6">
          {metrics.map(metric => (
            <div key={metric.label} className="min-w-0">
              <dt className="text-xs font-medium text-body">{metric.label}</dt>
              <dd className="mt-1.5 text-2xl font-semibold tracking-tight text-heading tabular-nums">
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>

        {anyError && !anyLoading && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--workspace-divider)] pt-4 text-sm text-body">
            <span>Some access metrics could not be loaded from the backend service.</span>
            <Button variant="outline" onClick={retryAll}>
              Retry
            </Button>
          </div>
        )}
      </section>

      <ApplicationsGrid basePath={basePath} />
    </div>
  )
}
