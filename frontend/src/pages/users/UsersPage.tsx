import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Search, ShieldCheck, UserPlus, Users, X } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import {
  createStaff,
  getStaff,
  updateStaff,
  type StaffInput,
  type StaffMember,
  type StaffRole,
} from '../../features/admin/adminApi'
import { formatDate } from '../../utils/formatDate'

const staffRoles: StaffRole[] = ['ADMIN', 'MANAGER', 'CASHIER', 'INVENTORY_STAFF']

const roleLabels: Record<StaffRole, string> = {
  ADMIN: 'Administrator',
  MANAGER: 'Manager',
  CASHIER: 'Cashier',
  INVENTORY_STAFF: 'Inventory staff',
}

const emptyForm: StaffInput = {
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  password: '',
  role: 'CASHIER',
}

const errorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { error?: string } } }).response?.data?.error
  return message ?? fallback
}

export function UsersPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<StaffInput>(emptyForm)
  const [formError, setFormError] = useState('')
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  const staff = useQuery({ queryKey: ['staff', search], queryFn: () => getStaff(search) })
  const members = staff.data ?? []
  const activeCount = members.filter((member) => member.status === 'ACTIVE').length
  const roleCount = new Set(members.map((member) => member.role)).size
  const activeAdmins = members.filter((member) => member.role === 'ADMIN' && member.status === 'ACTIVE')
  const lastAdminId = activeAdmins.length === 1 ? activeAdmins[0].id : null

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['staff'] })
    void queryClient.invalidateQueries({ queryKey: ['admin-overview'] })
    void queryClient.invalidateQueries({ queryKey: ['admin-audit'] })
  }

  const update = useMutation({
    mutationFn: ({ id, values }: { id: string; values: { status?: StaffMember['status']; role?: StaffRole } }) => updateStaff(id, values),
    onSuccess: (member) => {
      setFeedback({ tone: 'success', text: `${member.name}'s access has been updated.` })
      refresh()
    },
    onError: (error) => setFeedback({ tone: 'error', text: errorMessage(error, 'That change could not be saved.') }),
  })

  const create = useMutation({
    mutationFn: createStaff,
    onSuccess: (member) => {
      setFormOpen(false)
      setForm(emptyForm)
      setFormError('')
      setFeedback({ tone: 'success', text: `${member.name} can now sign in as ${roleLabels[member.role as StaffRole] ?? member.role}.` })
      refresh()
    },
    onError: (error) => setFormError(errorMessage(error, 'The team member could not be created.')),
  })

  const openForm = () => {
    setForm(emptyForm)
    setFormError('')
    setFormOpen(true)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setFormError('')
    create.mutate({
      ...form,
      phoneNumber: form.phoneNumber?.trim() || undefined,
    })
  }

  return <section className="page-section staff-page">
    <div className="page-heading">
      <div>
        <p className="eyebrow">ADMIN / TEAM &amp; ROLES</p>
        <h1>Team &amp; roles</h1>
        <p className="muted">Add staff, assign what each person can access, and suspend accounts instantly.</p>
      </div>
      <button className="button primary" onClick={openForm}><UserPlus size={16} /> Add team member</button>
    </div>

    {feedback && <p className={feedback.tone === 'success' ? 'staff-feedback' : 'staff-feedback error'} role="status">
      {feedback.tone === 'success' && <CheckCircle2 size={15} />}
      {feedback.text}
    </p>}

    <div className="staff-summary">
      <div><Users size={18} /><strong>{members.length}</strong><span>Team members</span></div>
      <div><CheckCircle2 size={18} /><strong>{activeCount}</strong><span>Active accounts</span></div>
      <div><ShieldCheck size={18} /><strong>{roleCount}</strong><span>Roles in use</span></div>
    </div>

    <section className="card module-card staff-card">
      <div className="module-toolbar">
        <div className="table-search">
          <Search size={16} />
          <input
            placeholder="Search the team by name or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search team members"
          />
        </div>
        <span className="staff-hint">Role changes take effect on the member's next page load.</span>
      </div>

      {staff.isError
        ? <p className="auth-error">The team directory could not be loaded. Check your administrator access.</p>
        : staff.isLoading
          ? <p className="muted staff-loading">Loading the team…</p>
          : members.length === 0
            ? <div className="staff-empty">
                <Users size={24} />
                <p>{search ? 'No team members match that search.' : 'No staff accounts yet. Add your first manager or cashier.'}</p>
              </div>
            : <div className="table-wrap"><table>
                <thead><tr><th>Team member</th><th>Role</th><th>Status</th><th>Joined</th><th /></tr></thead>
                <tbody>{members.map((member) => {
                  const isSelf = member.id === user?.id
                  const isLastAdmin = member.id === lastAdminId
                  const locked = isSelf || isLastAdmin
                  const lockReason = isSelf
                    ? 'You cannot change your own role or suspend your own account.'
                    : 'The boutique must keep at least one active administrator.'
                  return <tr key={member.id}>
                    <td>
                      <span className="staff-identity">
                        <span className="staff-avatar">{(member.firstName[0] ?? '') + (member.lastName[0] ?? '')}</span>
                        <span>
                          <b>{member.name}{isSelf && <em> · you</em>}{isLastAdmin && <em> · only admin</em>}</b>
                          <small>{member.email || member.phoneNumber || 'No contact details'}</small>
                        </span>
                      </span>
                    </td>
                    <td>
                      <select
                        className="catalog-select role-select"
                        value={member.role}
                        disabled={locked || update.isPending}
                        title={locked ? lockReason : undefined}
                        aria-label={`Role for ${member.name}`}
                        onChange={(event) => update.mutate({ id: member.id, values: { role: event.target.value as StaffRole } })}
                      >
                        {staffRoles.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
                      </select>
                    </td>
                    <td><span className={`status ${member.status.toLowerCase()}`}>{member.status.charAt(0)}{member.status.slice(1).toLowerCase()}</span></td>
                    <td>{formatDate(member.createdAt)}</td>
                    <td>
                      <button
                        className={`button ${member.status === 'ACTIVE' ? 'secondary' : 'primary'} small`}
                        disabled={locked || update.isPending}
                        title={locked ? lockReason : undefined}
                        onClick={() => update.mutate({
                          id: member.id,
                          values: { status: member.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' },
                        })}
                      >{member.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}</button>
                    </td>
                  </tr>
                })}</tbody>
              </table></div>}
    </section>

    {formOpen && <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}
    >
      <div className="modal staff-modal" role="dialog" aria-modal="true" aria-labelledby="staff-modal-title">
        <div className="modal-header">
          <div>
            <h2 id="staff-modal-title">Add team member</h2>
            <p className="muted">They can sign in immediately with the password you set.</p>
          </div>
          <button className="icon-btn" onClick={() => setFormOpen(false)} aria-label="Close"><X size={18} /></button>
        </div>
        <form onSubmit={submit}>
          <div className="form-grid">
            <label>First name<input required maxLength={40} value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} /></label>
            <label>Last name<input required maxLength={40} value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} /></label>
            <label className="full">Work email<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="name@boutique.com" /></label>
            <label>Phone <span className="optional">optional</span><input value={form.phoneNumber ?? ''} onChange={(event) => setForm({ ...form, phoneNumber: event.target.value })} placeholder="+1 555 010 2030" /></label>
            <label>Role<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as StaffRole })}>
              {staffRoles.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
            </select></label>
            <label className="full">Temporary password<input required type="password" minLength={8} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 8 characters" /></label>
          </div>
          <p className="staff-role-note">{roleLabels[form.role]} access: {form.role === 'ADMIN' ? 'full control of the boutique, including team and settings.' : form.role === 'MANAGER' ? 'operations, catalog, reports and customers, without team administration.' : form.role === 'CASHIER' ? 'point of sale, online orders, payments and customers.' : 'catalog, categories, stock and suppliers.'}</p>
          {formError && <p className="auth-error" role="alert">{formError}</p>}
          <div className="modal-footer">
            <button type="button" className="button secondary" onClick={() => setFormOpen(false)}>Cancel</button>
            <button className="button primary" disabled={create.isPending}>{create.isPending ? 'Creating…' : 'Create account'}</button>
          </div>
        </form>
      </div>
    </div>}
  </section>
}
