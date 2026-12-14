import { Outlet, useLocation } from 'react-router-dom'
import AccessSidebar from './AccessSidebar.jsx'

export default function AccessLayout({ basePath }) {
  const location = useLocation()
  return (
    <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="workspace-frame hidden h-fit rounded-panel p-3 lg:block">
        <AccessSidebar basePath={basePath} />
      </aside>
      <div className="min-w-0 space-y-4" key={location.pathname}>
        <div className="workspace-frame rounded-panel p-3 lg:hidden">
          <AccessSidebar basePath={basePath} />
        </div>
        <Outlet />
      </div>
    </div>
  )
}
