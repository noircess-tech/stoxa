import { adminRoleLabels } from '../../../constants/roles.js'

export default function AdminBadge({ role, className = '' }) {
  return (
    <span className={`inline-flex min-h-7 items-center rounded-full border border-(--workspace-line) bg-panel/50 px-2.5 text-xs font-medium text-heading ${className}`}>
      {adminRoleLabels[role] ?? 'Administrator'}
    </span>
  )
}
