import { Outlet, useLocation } from 'react-router-dom'
import { useState } from 'react'
import AccessSidebar from './AccessSidebar.jsx'
import AccessMobileNav from './AccessMobileNav.jsx'

export default function AccessLayout({ basePath }) {
  const location = useLocation()
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false)

  return (
    <div className="access-theme min-h-dvh bg-[var(--color-access-canvas)] text-[var(--color-access-body)]">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[var(--color-access-border)] bg-[var(--color-access-canvas)]/95 backdrop-blur px-3 py-2.5 lg:px-4 lg:py-3">
        <button
          onClick={() => setMobileNavOpen(true)}
          className="access-mobile-only inline-flex items-center justify-center size-9 rounded-[var(--color-access-radius-md)] border border-[var(--color-access-border)] bg-[var(--color-access-panel)] text-[var(--color-access-heading)] hover:bg-[var(--color-access-surface)]"
          aria-label="Open navigation"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 7h18M3 12h18M3 17h18" />
          </svg>
        </button>

        <div className="access-desktop-only flex items-center gap-4 text-[var(--color-access-heading)]">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-access-muted)]">Access</span>
          <span className="text-sm font-semibold">{document.title.split(' | ')[0] || 'Access'}</span>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button className="access-desktop-only hidden lg:inline-flex items-center justify-center size-9 rounded-[var(--color-access-radius-md)] border border-[var(--color-access-border)] bg-[var(--color-access-panel)] text-[var(--color-access-heading)] hover:bg-[var(--color-access-surface)]" aria-label="Refresh">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 4v6a4 4 0 0 0 4 4h6M23 20v-6a4 4 0 0 0-4-4h-6" /></svg>
          </button>
          <button className="rounded-[var(--color-access-radius-md)] border border-[var(--color-access-border)] bg-[var(--color-access-panel)] text-[var(--color-access-heading)] px-3 py-2 text-xs font-medium hover:bg-[var(--color-access-surface)] transition-colors">
            Sign out
          </button>
        </div>
      </header>

      <main className="min-h-[calc(100dvh-4.5rem)]">
        <div className="grid gap-0 lg:grid-cols-[240px_minmax(0,1fr)]">
          {/* Single contextual sidebar — desktop persistent, mobile drawer */}
          <aside
            className="access-desktop-only lg:flex lg:flex-col lg:h-[calc(100dvh-4.5rem)] lg:border-r lg:border-[var(--color-access-border)] lg:bg-[var(--color-access-panel)]"
          >
            <AccessSidebar basePath={basePath} />
          </aside>

          <div className="min-w-0 space-y-0">
            {/* Mobile drawer overlay */}
            {mobileNavOpen && (
              <>
                <div className="access-mobile-only fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={() => setMobileNavOpen(false)} />
                <div className="access-mobile-only fixed inset-y-0 left-0 z-50 w-[280px] border-r border-[var(--color-access-border)] bg-[var(--color-access-panel)] transform translate-x-full transition-transform duration-250 ease-in-out" style={{ transform: mobileNavOpen ? 'translateX(0)' : 'translateX(-100%)' }}>
                  <div className="flex items-center justify-between gap-3 border-b border-[var(--color-access-border)] bg-[var(--color-access-panel)] px-4 py-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-access-muted)]">Access</span>
                    <button onClick={() => setMobileNavOpen(false)} className="size-8 rounded-[var(--color-access-radius-md)] border border-[var(--color-access-border)] bg-[var(--color-access-surface)] text-[var(--color-access-heading)] hover:bg-[var(--color-access-raised)]">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
                    </button>
                  </div>
                  <AccessSidebar basePath={basePath} isMobile />
                </div>
              </>
            )}

            <div className="p-4 lg:p-6">
              <Outlet context={{ location }} />
            </div>
          </div>
        </div>
      </main>

      <AccessMobileNav basePath={basePath} isOpen={mobileNavOpen} onToggle={() => setMobileNavOpen(false)} />
    </div>
  )
}
