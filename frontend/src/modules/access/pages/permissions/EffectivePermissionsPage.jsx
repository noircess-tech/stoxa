import { useState } from 'react'
import Button from '../../../../components/ui/Button.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import PermissionMatrix from '../../components/permissions/PermissionMatrix.jsx'
import AccessOverviewCard from '../../components/shared/AccessOverviewCard.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AccessSectionCard from '../../components/shared/AccessSectionCard.jsx'
import { useEffectiveAccess } from '../../hooks/useEffectiveAccess.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useUsers } from '../../hooks/useUsers.js'
import { formatName } from '../../utils/accessFormatters.js'

export default function EffectivePermissionsPage({ basePath = '' }) {
  const { items: users, loading: usersLoading, error: usersError, refresh } = useUsers()
  const { items: catalogue, loading: permsLoading, error: permsError, refresh: refreshPerms } = usePermissions()
  const [userId, setUserId] = useState('')
  const { data, loading, error } = useEffectiveAccess(userId)

  const effective = data?.permissions || data?.effectivePermissions || data?.items || []
  const codes = effective.map(item => item.code || item.permissionCode || item.id || item).filter(Boolean)
  const known = new Set(catalogue.map(item => item.code || item.permissionCode || item.id).filter(Boolean))
  const listPath = basePath ? `${basePath}/permissions` : '..'

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '../..' },
          { label: 'Permissions', to: listPath },
          { label: 'Effective permissions' },
        ]}
        title="Effective permissions"
        description="Inspect the resulting permissions for a user based on assigned roles, module availability, and scope."
        action={
          <Button variant="outline" to={listPath}>
            Catalogue
          </Button>
        }
      />

      <AccessSectionCard
        title="Select member"
        description="Choose a user to compute effective access permissions across assigned roles."
      >
        <label className="block max-w-xl">
          <span className="mb-1.5 block text-sm font-medium text-heading">User</span>
          <select value={userId} onChange={e => setUserId(e.target.value)} className="stoxa-input">
            <option value="">Select a user</option>
            {users.map(user => {
              const id = user.id || user.userId
              const name = formatName(user)
              return (
                <option key={id} value={id}>
                  {name} ({user.email || id})
                </option>
              )
            })}
          </select>
        </label>
      </AccessSectionCard>

      <AccessPageState
        loading={usersLoading || permsLoading}
        error={usersError || permsError}
        onRetry={() => { refresh(); refreshPerms() }}
      />

      {userId && (
        <AccessPageState
          loading={loading}
          error={error}
          empty={!loading && !error && codes.length === 0}
          emptyTitle="No effective permissions"
          emptyDescription="This user has no effective permissions yet, or none are granted by their assigned roles."
        />
      )}

      {userId && !loading && !error && codes.length > 0 && (
        <>
          <AccessOverviewCard
            title="Effective permission summary"
            metrics={[
              { label: 'Effective permissions', value: codes.length },
              { label: 'Matched in catalogue', value: codes.filter(code => known.has(code)).length },
              { label: 'Outside catalogue', value: codes.filter(code => !known.has(code)).length },
              { label: 'Assigned roles', value: Array.isArray(data?.roles) ? data.roles.length : 1 },
            ]}
          />

          <AccessSectionCard
            title="Permission matrix"
            description="Read-only breakdown of effective permissions granted to this user."
          >
            <PermissionMatrix items={catalogue} selected={codes} readOnly emptyMessage="No catalogue loaded." />
          </AccessSectionCard>
        </>
      )}

      {!userId && !usersLoading && (
        <AccessSectionCard title="Waiting for selection" description="Select a user above to inspect their effective access matrix." />
      )}
    </div>
  )
}
