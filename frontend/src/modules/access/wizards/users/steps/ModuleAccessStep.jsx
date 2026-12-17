import ErrorMessage from '../../../../../components/feedback/ErrorMessage.jsx'
import FormSection from '../../../../../components/forms/FormSection.jsx'
import Button from '../../../../../components/ui/Button.jsx'
import Card from '../../../../../components/ui/Card.jsx'
import Spinner from '../../../../../components/ui/Spinner.jsx'
import { titleCase } from '../../../utils/accessFormatters.js'

export default function ModuleAccessStep({
  subscribedModuleCodes,
  moduleAssignments,
  assignmentsLoading,
  assignmentsError,
  onRetryAssignments,
  selectedRoles,
  selectedDepartmentIds,
  selectedBusinessUnitIds,
}) {
  const assignedByScope = new Map()
  for (const assignment of moduleAssignments) {
    const code = String(assignment.moduleCode || '').toUpperCase()
    if (!code) continue
    const level = String(assignment.level || assignment.targetType || '').toUpperCase()
    const scopeId = assignment.scopeId || assignment.targetId || ''
    const matchesOrg = level === 'ORGANISATION' || !level
    const matchesDept = level === 'DEPARTMENT' && selectedDepartmentIds.includes(scopeId)
    const matchesUnit = level === 'BUSINESS_UNIT' && selectedBusinessUnitIds.includes(scopeId)
    if (matchesOrg || matchesDept || matchesUnit) {
      const reasons = assignedByScope.get(code) || []
      reasons.push(titleCase(level || 'ORGANISATION'))
      assignedByScope.set(code, reasons)
    }
  }

  const roleModuleCodes = new Set()
  const permissionCodes = new Set()
  for (const role of selectedRoles) {
    for (const mod of role.modules || role.moduleCodes || []) {
      const code = typeof mod === 'string' ? mod : mod?.moduleCode || mod?.code
      if (code) roleModuleCodes.add(String(code).toUpperCase())
    }
    for (const perm of role.permissions || []) {
      const code = typeof perm === 'string' ? perm : perm?.code || perm?.permission?.code
      if (code) permissionCodes.add(code)
    }
  }

  const resultingModules = subscribedModuleCodes.filter(code => {
    const upper = String(code).toUpperCase()
    const inOrgScope = moduleAssignments.length === 0 || assignedByScope.has(upper)
    const inRoleScope = roleModuleCodes.size === 0 || roleModuleCodes.has(upper)
    return inOrgScope && inRoleScope
  })

  return (
    <FormSection
      title="Module access"
      description="Resulting module availability derived from subscription entitlements, organisational assignments, and assigned roles."
    >
      {assignmentsLoading && !moduleAssignments.length ? (
        <Spinner label="Calculating module availability" />
      ) : (
        <div className="grid gap-4">
          {assignmentsError && !moduleAssignments.length && (
            <div className="space-y-2">
              <ErrorMessage>{assignmentsError}</ErrorMessage>
              <Button variant="outline" onClick={onRetryAssignments}>Retry</Button>
            </div>
          )}

          <Card as="section" surface="inset">
            <h3 className="text-sm font-semibold text-heading">Available modules</h3>
            {subscribedModuleCodes.length === 0 ? (
              <p className="mt-2 text-sm text-body">No subscribed business modules are active on this organisation.</p>
            ) : resultingModules.length === 0 ? (
              <p className="mt-2 text-sm text-body">
                No subscribed modules match the selected organisational assignments and role scope.
              </p>
            ) : (
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {resultingModules.map(code => {
                  const scopes = assignedByScope.get(String(code).toUpperCase())
                  return (
                    <li key={code} className="rounded-control border border-[var(--workspace-line)] px-3 py-2 text-sm">
                      <span className="block font-medium text-heading">{titleCase(code)}</span>
                      <span className="block text-xs text-body">
                        {scopes?.length ? `Assigned via ${[...new Set(scopes)].join(', ')}` : 'Entitled by subscription'}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          <Card as="section" surface="inset">
            <h3 className="text-sm font-semibold text-heading">Role permissions summary</h3>
            {selectedRoles.length === 0 ? (
              <p className="mt-2 text-sm text-body">No roles selected yet.</p>
            ) : permissionCodes.size === 0 ? (
              <p className="mt-2 text-sm text-body">
                {selectedRoles.length} role(s) selected. Effective permissions will be evaluated upon creation.
              </p>
            ) : (
              <p className="mt-2 text-sm text-body">
                {permissionCodes.size} effective permission(s) across {selectedRoles.length} selected role(s).
              </p>
            )}
          </Card>
        </div>
      )}
    </FormSection>
  )
}
