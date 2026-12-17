import { useMemo, useState } from 'react'
import AdaptiveSearch from '../../../../../components/adaptive/AdaptiveSearch.jsx'
import ErrorMessage from '../../../../../components/feedback/ErrorMessage.jsx'
import FormError from '../../../../../components/forms/FormError.jsx'
import FormSection from '../../../../../components/forms/FormSection.jsx'
import Button from '../../../../../components/ui/Button.jsx'
import Checkbox from '../../../../../components/ui/Checkbox.jsx'
import Spinner from '../../../../../components/ui/Spinner.jsx'
import { isRoleEligible } from '../../../schemas/userSchemas.js'
import { titleCase } from '../../../utils/accessFormatters.js'

export default function RoleAssignmentStep({
  roles,
  rolesLoading,
  rolesError,
  onRetryRoles,
  values,
  errors,
  onToggleRole,
  disabled,
}) {
  const [query, setQuery] = useState('')

  const filteredRoles = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return roles
    return roles.filter(role =>
      [role.name, role.code, role.description, role.scopeType, role.dataScope]
        .some(v => String(v || '').toLowerCase().includes(q))
    )
  }, [roles, query])

  return (
    <FormSection
      title="Role assignment"
      description="Assign one or more eligible organisational roles. Permissions are governed by STOXA's central permission catalogue."
    >
      {rolesLoading && !roles.length ? (
        <Spinner label="Loading roles" />
      ) : rolesError && !roles.length ? (
        <div className="space-y-3">
          <ErrorMessage>{rolesError}</ErrorMessage>
          <Button variant="outline" onClick={onRetryRoles}>Retry</Button>
        </div>
      ) : roles.length === 0 ? (
        <p className="text-sm text-body">No custom organisational roles are configured yet.</p>
      ) : (
        <div className="space-y-3">
          <AdaptiveSearch value={query} onChange={setQuery} label="Search roles" />
          <div className="grid max-h-72 gap-2 overflow-y-auto pr-1">
            {filteredRoles.length === 0 ? (
              <p className="text-sm text-body">No roles match your search.</p>
            ) : filteredRoles.map(role => {
              const id = role.id || role.roleId
              const eligible = isRoleEligible(role, values.departmentIds, values.businessUnitIds)
              const checked = values.roleIds.includes(id)
              const scope = role.scopeType || role.dataScope
              const permissionCount = Array.isArray(role.permissions)
                ? role.permissions.length
                : role.permissionCount

              return (
                <label
                  key={id}
                  className={`public-inset flex min-h-11 items-start gap-3 rounded-control px-3 py-2.5 ${
                    eligible ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
                  }`}
                >
                  <Checkbox
                    checked={checked}
                    disabled={disabled || !eligible}
                    onChange={() => onToggleRole(id)}
                    className="mt-0.5"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-heading">
                      <span>{role.name}</span>
                      {role.code && <span className="text-xs text-body">({role.code})</span>}
                    </span>
                    {role.description && (
                      <span className="mt-0.5 block text-xs text-body">{role.description}</span>
                    )}
                    <span className="mt-1 block text-xs text-body">
                      {scope ? `Scope: ${titleCase(scope)}` : 'Scope: Organisation'}
                      {typeof permissionCount === 'number' ? ` · ${permissionCount} permission(s)` : ''}
                      {!eligible ? ' · Requires matching department or business unit' : ''}
                    </span>
                  </span>
                </label>
              )
            })}
          </div>
        </div>
      )}
      <FormError>{errors.roleIds}</FormError>
    </FormSection>
  )
}
