import AccessRoutes from '../../access/access.routes.jsx'
import { adminPath } from '../config/adminNavigation.js'

export default function AdminAccessPage() {
  return (
    <div className="space-y-0">
      <AccessRoutes basePath={adminPath('access')} />
    </div>
  )
}
