import { useMemo, useState } from 'react'
import AdaptiveSearch from '../../../../../components/adaptive/AdaptiveSearch.jsx'
import ErrorMessage from '../../../../../components/feedback/ErrorMessage.jsx'
import FormError from '../../../../../components/forms/FormError.jsx'
import FormSection from '../../../../../components/forms/FormSection.jsx'
import Button from '../../../../../components/ui/Button.jsx'
import Checkbox from '../../../../../components/ui/Checkbox.jsx'
import Spinner from '../../../../../components/ui/Spinner.jsx'
import { isBusinessUnitEligible } from '../../../schemas/userSchemas.js'

export default function OrganisationAssignmentStep({
  organisationName,
  departments,
  departmentsLoading,
  departmentsError,
  onRetryDepartments,
  businessUnits,
  businessUnitsLoading,
  businessUnitsError,
  onRetryBusinessUnits,
  values,
  errors,
  onToggleDepartment,
  onToggleBusinessUnit,
  disabled,
}) {
  const [deptQuery, setDeptQuery] = useState('')
  const [unitQuery, setUnitQuery] = useState('')

  const filteredDepartments = useMemo(() => {
    const q = deptQuery.trim().toLowerCase()
    if (!q) return departments
    return departments.filter(dept =>
      [dept.name, dept.code, dept.description].some(v => String(v || '').toLowerCase().includes(q))
    )
  }, [departments, deptQuery])

  const departmentNameById = useMemo(() => {
    const map = new Map()
    for (const dept of departments) {
      map.set(dept.id || dept.departmentId, dept.name)
    }
    return map
  }, [departments])

  const eligibleUnits = useMemo(
    () => businessUnits.filter(unit => isBusinessUnitEligible(unit, values.departmentIds)),
    [businessUnits, values.departmentIds]
  )

  const filteredUnits = useMemo(() => {
    const q = unitQuery.trim().toLowerCase()
    if (!q) return eligibleUnits
    return eligibleUnits.filter(unit =>
      [unit.name, unit.code, unit.type, unit.description].some(v => String(v || '').toLowerCase().includes(q))
    )
  }, [eligibleUnits, unitQuery])

  return (
    <div className="grid gap-6">
      <div className="public-inset rounded-card px-4 py-3 text-sm">
        <span className="text-body">Organisation: </span>
        <span className="font-semibold text-heading">{organisationName || 'Current organisation'}</span>
      </div>

      <FormSection
        title="Departments"
        description="Assign the user to one or more departments within the organisation."
      >
        {departmentsLoading && !departments.length ? (
          <Spinner label="Loading departments" />
        ) : departmentsError && !departments.length ? (
          <div className="space-y-3">
            <ErrorMessage>{departmentsError}</ErrorMessage>
            <Button variant="outline" onClick={onRetryDepartments}>Retry</Button>
          </div>
        ) : departments.length === 0 ? (
          <p className="text-sm text-body">No departments have been created for this organisation yet.</p>
        ) : (
          <div className="space-y-3">
            <AdaptiveSearch value={deptQuery} onChange={setDeptQuery} label="Search departments" />
            <div className="grid max-h-60 gap-2 overflow-y-auto pr-1">
              {filteredDepartments.length === 0 ? (
                <p className="text-sm text-body">No departments match your search.</p>
              ) : filteredDepartments.map(dept => {
                const id = dept.id || dept.departmentId
                const checked = values.departmentIds.includes(id)
                return (
                  <label
                    key={id}
                    className="public-inset flex min-h-11 cursor-pointer items-start gap-3 rounded-control px-3 py-2.5"
                  >
                    <Checkbox
                      checked={checked}
                      disabled={disabled}
                      onChange={() => onToggleDepartment(id)}
                      className="mt-0.5"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-heading">
                        {dept.name}
                        {dept.code && <span className="ml-2 text-xs text-body">({dept.code})</span>}
                      </span>
                      {dept.description && <span className="mt-0.5 block text-xs text-body">{dept.description}</span>}
                    </span>
                  </label>
                )
              })}
            </div>
          </div>
        )}
        <FormError>{errors.departmentIds}</FormError>
      </FormSection>

      <FormSection
        title="Business units"
        description="Assign independent business units or units belonging to the selected departments."
      >
        {businessUnitsLoading && !businessUnits.length ? (
          <Spinner label="Loading business units" />
        ) : businessUnitsError && !businessUnits.length ? (
          <div className="space-y-3">
            <ErrorMessage>{businessUnitsError}</ErrorMessage>
            <Button variant="outline" onClick={onRetryBusinessUnits}>Retry</Button>
          </div>
        ) : businessUnits.length === 0 ? (
          <p className="text-sm text-body">No business units have been created for this organisation yet.</p>
        ) : eligibleUnits.length === 0 ? (
          <p className="text-sm text-body">
            All configured business units belong to departments. Select a department above to view and assign its business units.
          </p>
        ) : (
          <div className="space-y-3">
            <AdaptiveSearch value={unitQuery} onChange={setUnitQuery} label="Search business units" />
            <div className="grid max-h-60 gap-2 overflow-y-auto pr-1">
              {filteredUnits.length === 0 ? (
                <p className="text-sm text-body">No business units match your search.</p>
              ) : filteredUnits.map(unit => {
                const id = unit.id || unit.businessUnitId
                const deptId = unit.departmentId || unit.department?.id
                const deptName = unit.department?.name || (deptId ? departmentNameById.get(deptId) : '')
                const checked = values.businessUnitIds.includes(id)
                return (
                  <label
                    key={id}
                    className="public-inset flex min-h-11 cursor-pointer items-start gap-3 rounded-control px-3 py-2.5"
                  >
                    <Checkbox
                      checked={checked}
                      disabled={disabled}
                      onChange={() => onToggleBusinessUnit(id)}
                      className="mt-0.5"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-heading">
                        {unit.name}
                        {unit.code && <span className="ml-2 text-xs text-body">({unit.code})</span>}
                      </span>
                      <span className="mt-0.5 block text-xs text-body">
                        {deptName ? `Department: ${deptName}` : 'Independent business unit'}
                      </span>
                    </span>
                  </label>
                )
              })}
            </div>
          </div>
        )}
        <FormError>{errors.businessUnitIds}</FormError>
      </FormSection>
    </div>
  )
}
