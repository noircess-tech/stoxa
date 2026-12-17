import { Outlet } from 'react-router-dom'
import SecuritySidebar from './SecuritySidebar.jsx'

export default function SecurityLayout({ basePath = '' }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="workspace-frame hidden h-fit rounded-panel p-3 lg:block">
        <SecuritySidebar basePath={basePath} />
      </aside>
      <div className="min-w-0 space-y-4">
        <div className="workspace-frame rounded-panel p-3 lg:hidden">
          <SecuritySidebar basePath={basePath} />
        </div>
        <Outlet />
      </div>
    </div>
  )
}
