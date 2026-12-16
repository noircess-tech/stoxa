import { Link } from 'react-router-dom'
import { ShieldAlert, Clock, User, Building2 } from 'lucide-react'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import Button from '../../../../components/ui/Button.jsx'

const MOCK_LOGS = [
  { id: '1', actor: 'admin@stoxa.com', action: 'User invited', target: 'sarah@acme.com', module: 'Users', at: new Date(Date.now() - 3600000).toISOString(), status: 'success' },
  { id: '2', actor: 'admin@stoxa.com', action: 'Role created', target: 'Finance Manager', module: 'Roles', at: new Date(Date.now() - 7200000).toISOString(), status: 'success' },
  { id: '3', actor: 'manager@stoxa.com', action: 'Permission assigned', target: 'FINANCE.INVOICES.RECORD.CREATE', module: 'Permissions', at: new Date(Date.now() - 10800000).toISOString(), status: 'success' },
  { id: '4', actor: 'admin@stoxa.com', action: 'Department deactivated', target: 'Warehouse', module: 'Departments', at: new Date(Date.now() - 86400000).toISOString(), status: 'warning' },
  { id: '5', actor: 'user@stoxa.com', action: 'Failed sign-in', target: 'admin@stoxa.com', module: 'Security', at: new Date(Date.now() - 172800000).toISOString(), status: 'danger' },
]

export default function AuditLogsPage({ basePath = '' }) {
  return (
    <div className="space-y-6">
      <AccessHeader
        title="Audit Logs"
        description="Review access and security events across your organisation."
      />

      <section className="access-section space-y-0">
        <div className="access-section-header">
          <div>
            <h2 className="access-section-title">Recent activity</h2>
            <p className="access-section-description">Access and security events recorded for your organisation.</p>
          </div>
        </div>
        <div className="access-section-body">
          <div className="access-desktop-only">
            <table className="access-table">
              <thead>
                <tr>
                  <th className="w-40">Time</th>
                  <th>Actor</th>
                  <th className="w-48">Action</th>
                  <th className="w-32">Module</th>
                  <th className="w-32">Target</th>
                  <th className="w-24">Status</th>
                </tr>
              </thead>
              <tbody>
                {MOCK_LOGS.map(log => (
                  <tr key={log.id}>
                    <td>
                      <p className="text-sm text-[var(--color-access-heading)]">{new Date(log.at).toLocaleDateString()}</p>
                      <p className="text-xs text-[var(--color-access-body)]">{new Date(log.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="size-6 rounded-full bg-[var(--color-access-blue-light)] text-[var(--color-access-blue)] grid place-items-center text-xs font-bold">
                          {(log.actor || 'A')[0].toUpperCase()}
                        </div>
                        <p className="text-sm text-[var(--color-access-heading)] truncate">{log.actor}</p>
                      </div>
                    </td>
                    <td>
                      <p className="text-sm text-[var(--color-access-heading)]">{log.action}</p>
                    </td>
                    <td>
                      <p className="text-sm text-[var(--color-access-heading)] truncate">{log.module}</p>
                    </td>
                    <td>
                      <p className="text-sm text-[var(--color-access-heading)] truncate">{log.target}</p>
                    </td>
                    <td>
                      <span className={`access-badge ${log.status === 'success' ? 'access-badge-active' : log.status === 'warning' ? 'access-badge-inactive' : 'access-badge-danger'}`}>
                        {log.status.charAt(0).toUpperCase() + log.status.slice(1)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="access-mobile-only space-y-2">
            {MOCK_LOGS.map(log => (
              <div key={log.id} className="access-session-item">
                <div className="min-w-0 flex-1">
                  <p className="access-session-device">{log.action}</p>
                  <p className="access-session-meta">
                    {log.actor} • {log.module} • {new Date(log.at).toLocaleDateString()}
                  </p>
                </div>
                <span className={`access-badge ${log.status === 'success' ? 'access-badge-active' : log.status === 'warning' ? 'access-badge-inactive' : 'access-badge-danger'}`}>
                  {log.status.charAt(0).toUpperCase() + log.status.slice(1)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
