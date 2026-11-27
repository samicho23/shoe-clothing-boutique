import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, BarChart3, ClipboardList, Package, Users } from 'lucide-react'
import { getAdminAuditLogs, getAdminOverview, type AdminOverview, type AuditLog } from '../../features/admin/adminApi'
import { formatDate } from '../../utils/formatDate'

const shortcuts = [
  { to: '/users', label: 'Team & roles', detail: 'Add staff, assign access and suspend accounts.', icon: Users },
  { to: '/orders', label: 'Online orders', detail: 'Follow every customer order and update its status.', icon: ClipboardList },
  { to: '/products', label: 'Catalog', detail: 'Manage products, prices and availability.', icon: Package },
  { to: '/reports', label: 'Reports', detail: 'Review revenue, stock and performance.', icon: BarChart3 },
]

export function AdminPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([getAdminOverview(), getAdminAuditLogs()])
      .then(([metrics, auditLogs]) => {
        setOverview(metrics)
        setLogs(auditLogs)
      })
      .catch(() => setError('Administrator data could not be loaded. Check your permissions.'))
  }, [])

  return <section className="page-section">
    <div className="page-heading">
      <div>
        <p className="eyebrow">ADMIN / ADMINISTRATION</p>
        <h1>Admin centre</h1>
        <p className="muted">Full oversight of people, orders, catalog and activity across the boutique.</p>
      </div>
    </div>

    {error && <p className="auth-error" role="alert">{error}</p>}

    <div className="stats-grid">
      <Stat label="Accounts" value={overview?.users} note="Customers and staff" />
      <Stat label="Active products" value={overview?.products} note="Visible in the catalog" />
      <Stat label="Open contacts" value={overview?.openContacts} note="Awaiting a reply" />
      <Stat label="Audit events" value={overview?.auditLogs} note="Recorded changes" />
    </div>

    <div className="admin-shortcuts">
      {shortcuts.map((shortcut) => <Link key={shortcut.to} to={shortcut.to} className="admin-shortcut">
        <shortcut.icon size={18} />
        <b>{shortcut.label} <ArrowUpRight size={12} /></b>
        <small>{shortcut.detail}</small>
      </Link>)}
    </div>

    <section className="card module-card">
      <div className="card-heading">
        <div><h2>Recent audit activity</h2><p className="muted">Every sensitive change is recorded with its author.</p></div>
      </div>
      {logs.length
        ? <div className="table-wrap"><table>
            <thead><tr><th>Action</th><th>Resource</th><th>Administrator</th><th>Date</th></tr></thead>
            <tbody>{logs.map((log) => <tr key={log.id}>
              <td><b>{log.action}</b></td>
              <td>{log.resource}</td>
              <td>{log.user ? `${log.user.firstName} ${log.user.lastName}` : 'System'}</td>
              <td>{formatDate(log.createdAt)}</td>
            </tr>)}</tbody>
          </table></div>
        : <p className="muted staff-loading">No audit activity recorded yet.</p>}
    </section>
  </section>
}

function Stat({ label, value, note }: { label: string; value?: number; note: string }) {
  return <div className="stat-card">
    <div className="stat-top"><span>{label}</span></div>
    <strong>{value ?? '—'}</strong>
    <span className="stat-note">{note}</span>
  </div>
}
