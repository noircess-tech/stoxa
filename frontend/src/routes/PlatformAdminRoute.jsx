import { Navigate, Outlet, useLocation } from 'react-router-dom'
import Button from '../components/ui/Button.jsx'
import Spinner from '../components/ui/Spinner.jsx'
import { adminPaths } from '../constants/routePaths.js'
import { isAdminRole } from '../constants/roles.js'
import { useAdminAuth } from '../modules/admin-authentication/context/AdminAuthContext.jsx'

function AdminRouteState({ title, description, onRetry }) {
  return (
    <div className="workspace-shell grid min-h-dvh place-items-center bg-canvas px-4 text-body" data-theme="dark">
      <section className="workspace-frame w-full max-w-md rounded-panel p-7">
        <h1 className="text-2xl font-semibold text-heading">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed">{description}</p>
        {onRetry && <Button className="mt-5" variant="secondary" onClick={onRetry}>Try again</Button>}
      </section>
    </div>
  )
}

export default function PlatformAdminRoute({ requiredRoles }) {
  const { state, refresh } = useAdminAuth()
  const location = useLocation()

  if (state.status === 'loading') {
    return <main className="workspace-shell grid min-h-dvh place-items-center bg-canvas text-body" data-theme="dark">
      <Spinner label="Checking administrator access" />
    </main>
  }

  if (state.status === 'error') {
    return <AdminRouteState title="Admin session unavailable"
      description="We couldn’t confirm your administrator session. Please try again."
      onRetry={() => void refresh()} />
  }

  if (state.status !== 'authenticated') {
    return <Navigate to={adminPaths.login} replace state={{ from: location.pathname + location.search }} />
  }

  if (!state.adminId || !isAdminRole(state.role)) {
    return <AdminRouteState title="Administrator access denied"
      description="This account does not have an active STOXA administrator identity." />
  }

  const accountStatus = state.account?.status
  if (accountStatus && String(accountStatus).toUpperCase() !== 'ACTIVE') {
    return <AdminRouteState title="Administrator account unavailable"
      description="Your administrator account is not active. Contact a Super Admin for help." />
  }

  if (requiredRoles && !requiredRoles.includes(state.role)) {
    return <AdminRouteState title="Access restricted"
      description="This page is available only to administrators with the required role." />
  }

  return <Outlet />
}
