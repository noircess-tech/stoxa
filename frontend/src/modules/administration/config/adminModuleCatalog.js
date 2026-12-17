import {
  AppWindow, Bell, BookOpenText, Building2, ChartNoAxesCombined, CreditCard,
  FileText, Fingerprint, GitBranch, HeartHandshake, KeyRound, Layers3,
  Network, Settings2, ShieldCheck, UsersRound,
} from 'lucide-react'

// IDs and release sprints are the platform catalogue, not permission grants.
export const adminModuleCatalog = [
  { id: 'PM-01', name: 'Tenant', description: 'Tenant lifecycle and isolation.', icon: Network, releaseSprint: 4, placement: 'grid' },
  { id: 'PM-02', name: 'Organisation', description: 'Registered organisations and their status.', icon: Building2, releaseSprint: 4, placement: 'grid' },
  { id: 'PM-03', name: 'Account', description: 'Your administrator profile, security and preferences.', icon: UsersRound, releaseSprint: 2, placement: 'dock', path: 'account' },
  { id: 'PM-04', name: 'Identity', description: 'Identity verification and account security.', icon: Fingerprint, releaseSprint: 3, placement: 'grid' },
  { id: 'PM-05', name: 'Access', description: 'Roles and access policies.', icon: KeyRound, releaseSprint: 3, placement: 'grid', path: 'access' },
  { id: 'PM-06', name: 'Space', description: 'Shared administrative workspaces.', icon: Layers3, releaseSprint: 10, placement: 'dock', path: 'space' },
  { id: 'PM-07', name: 'Work Flow', description: 'Platform workflows and automation.', icon: GitBranch, releaseSprint: 11, placement: 'grid' },
  { id: 'PM-08', name: 'Insights', description: 'Platform performance and usage insights.', icon: ChartNoAxesCombined, releaseSprint: 12, placement: 'grid' },
  { id: 'PM-10', name: 'Notifications', description: 'Platform notices and communications.', icon: Bell, releaseSprint: 8, placement: 'grid' },
  { id: 'PM-11', name: 'Audit', description: 'Administrative and security activity.', icon: FileText, releaseSprint: 8, placement: 'grid' },
  { id: 'PM-12', name: 'Settings', description: 'Platform-wide configuration.', icon: Settings2, releaseSprint: 7, placement: 'grid' },
  { id: 'PM-13', name: 'Subscription', description: 'Plans, billing and payments.', icon: CreditCard, releaseSprint: 6, placement: 'grid' },
  { id: 'PM-14', name: 'Application', description: 'Application availability and configuration.', icon: AppWindow, releaseSprint: 7, placement: 'grid' },
  { id: 'PM-15', name: 'Support', description: 'Customer issues and support requests.', icon: HeartHandshake, releaseSprint: 32, placement: 'grid' },
  { id: 'PM-16', name: 'System', description: 'Platform health and maintenance.', icon: ShieldCheck, releaseSprint: 33, placement: 'grid' },
  { id: 'PM-18', name: 'Documents', description: 'Platform and administrative documents.', icon: BookOpenText, releaseSprint: 13, placement: 'grid' },
]

// Sprint 02's proposed module-level visibility. The API remains the authority for
// every operation and for access to any customer organisation.
const fullAccess = {
  SUPER_ADMIN: adminModuleCatalog.map(module => module.id),
  PLATFORM_ADMIN: ['PM-01', 'PM-04', 'PM-07', 'PM-10', 'PM-12', 'PM-14', 'PM-16'],
  FINANCE_ADMIN: ['PM-13'],
  SUPPORT_ADMIN: ['PM-15'],
  ORGANISATION_ADMIN: ['PM-01', 'PM-02'],
}

const restrictedAccess = {
  PLATFORM_ADMIN: ['PM-02', 'PM-03', 'PM-05', 'PM-06', 'PM-08', 'PM-11', 'PM-15', 'PM-18'],
  FINANCE_ADMIN: ['PM-02', 'PM-03', 'PM-06', 'PM-07', 'PM-08', 'PM-10', 'PM-11', 'PM-15', 'PM-18'],
  SUPPORT_ADMIN: ['PM-01', 'PM-02', 'PM-03', 'PM-04', 'PM-06', 'PM-07', 'PM-08', 'PM-10', 'PM-11', 'PM-13', 'PM-14', 'PM-16', 'PM-18'],
  ORGANISATION_ADMIN: ['PM-03', 'PM-04', 'PM-05', 'PM-06', 'PM-07', 'PM-08', 'PM-10', 'PM-11', 'PM-13', 'PM-14', 'PM-15', 'PM-18'],
}

export function adminModuleAccess(role, moduleId) {
  if (fullAccess[role]?.includes(moduleId)) return 'full'
  if (restrictedAccess[role]?.includes(moduleId)) return 'restricted'
  return 'none'
}

export function getAdminModulesForRole(role, { placement, authorisedIds } = {}) {
  const backendIds = Array.isArray(authorisedIds) ? new Set(authorisedIds) : null
  return adminModuleCatalog.filter(module =>
    (!placement || module.placement === placement) &&
    adminModuleAccess(role, module.id) !== 'none' &&
    (!backendIds || backendIds.has(module.id)))
}
