import { ShieldCheck } from 'lucide-react'
import { adminRoleLabels, adminRoles, isAdminRole } from '../../../../constants/roles.js'

const desktopRoleLabels = {
  ...adminRoleLabels,
  [adminRoles.SUPER_ADMIN]: 'Superadmin',
  [adminRoles.FINANCE_ADMIN]: 'Billing Admin',
}

export function desktopAdminRoleName(role) {
  return desktopRoleLabels[role]
}

export default function DesktopAdminBadge({ role }) {
  if (!isAdminRole(role)) return null

  return (
    <span className="desktop-admin-badge">
      <span className="desktop-admin-shield" aria-hidden="true">
        <ShieldCheck size={15} strokeWidth={1.8} />
      </span>
      Admin
    </span>
  )
}
