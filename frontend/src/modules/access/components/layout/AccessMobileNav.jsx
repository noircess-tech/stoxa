import { NavLink } from 'react-router-dom'
import { useState } from 'react'
import { LayoutGrid, Users, ShieldCheck, KeyRound, Building2, Store, Boxes, ShieldAlert, LogOut } from 'lucide-react'
import { accessSections } from '../../utils/accessConstants.js'

const icons = {
  overview: LayoutGrid,
  users: Users,
  roles: ShieldCheck,
  permissions: KeyRound,
  departments: Building2,
  'business-units': Store,
  modules: Boxes,
  'audit-logs': ShieldAlert,
  security: LogOut,
}

const tabBase = 'flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors'
const tabActive = 'text-[var(--color-access-blue-strong)]'
const tabInactive = 'text-[var(--color-access-muted)]'

const drawerItemBase = 'flex items-center justify-between gap-3 rounded-[var(--color-access-radius-md)] border border-transparent bg-transparent px-3 py-2.5 text-sm font-medium transition-colors'
const drawerItemActive = 'bg-[var(--color-access-blue-light)] text-[var(--color-access-blue-strong)] border-[var(--color-access-blue)]'
const drawerItemInactive = 'text-[var(--color-access-body)] hover:bg-[var(--color-access-surface)] hover:text-[var(--color-access-heading)]'

export default function AccessMobileNav({ basePath, isOpen, onToggle }) {
  const [drawerOpen, setDrawerOpen] = useState(isOpen)

  return (
    <>
      {/* Bottom tab bar on mobile */}
      <nav className="access-mobile-only fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--color-access-border)] bg-[var(--color-access-panel)]/95 backdrop-blur-md px-4 pb-2 pt-3">
        <div className="flex justify-around gap-1">
          {accessSections.map((section) => {
            const Icon = icons[section.id] || LayoutGrid
            const to = section.path ? `${basePath}/${section.path}` : basePath
            return (
              <NavLink key={section.id} to={to} end={!section.path}>
                {({ isActive }) => (
                  <div className={`${tabBase} ${isActive ? tabActive : tabInactive}`}>
                    <Icon size={18} className={isActive ? '' : 'opacity-60'} aria-hidden="true" />
                    <span className={isActive ? 'font-semibold' : 'font-normal'}>{section.label}</span>
                  </div>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>

      {/* Mobile drawer (opened from header hamburger) */}
      {drawerOpen && (
        <>
          <div className="access-mobile-only fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="access-mobile-only fixed inset-y-0 left-0 z-50 w-[280px] border-r border-[var(--color-access-border)] bg-[var(--color-access-panel)] transform transition-transform duration-250 ease-in-out" style={{ transform: drawerOpen ? 'translateX(0)' : 'translateX(-100%)' }}>
            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-access-border)] px-4 py-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-access-muted)]">Access</span>
              <button onClick={() => setDrawerOpen(false)} className="size-8 rounded-[var(--color-access-radius-md)] border border-[var(--color-access-border)] bg-[var(--color-access-surface)] text-[var(--color-access-heading)] hover:bg-[var(--color-access-raised)]">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </div>
            <nav className="p-3" aria-label="Access sections">
              {accessSections.map((section) => {
                const Icon = icons[section.id] || LayoutGrid
                const to = section.path ? `${basePath}/${section.path}` : basePath
                return (
                  <NavLink key={section.id} to={to} end={!section.path} onClick={() => setDrawerOpen(false)}>
                    {({ isActive }) => (
                      <div className={`${drawerItemBase} ${isActive ? drawerItemActive : drawerItemInactive}`}>
                        <div className="flex items-center gap-3">
                          <Icon size={16} className={isActive ? '' : 'opacity-60'} aria-hidden="true" />
                          <span>{section.label}</span>
                        </div>
                        <span className="text-[10px] font-medium">Open</span>
                      </div>
                    )}
                  </NavLink>
                )
              })}
              <div className="mt-4 pt-4 border-t border-[var(--color-access-border)]">
                <NavLink to={`${basePath}/security/sessions`} onClick={() => setDrawerOpen(false)}>
                  {() => (
                    <div className="flex items-center gap-3 rounded-[var(--color-access-radius-md)] border border-transparent px-3 py-2.5 text-sm font-medium text-[var(--color-access-body)] hover:bg-[var(--color-access-surface)] hover:text-[var(--color-access-heading)]">
                      <LogOut size={16} aria-hidden="true" />
                      <span>Sign out</span>
                    </div>
                  )}
                </NavLink>
              </div>
            </nav>
          </div>
        </>
      )}
    </>
  )
}
