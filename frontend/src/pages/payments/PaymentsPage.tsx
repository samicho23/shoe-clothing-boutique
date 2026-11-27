import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, CreditCard, Search, X } from 'lucide-react'
import { createWorkspaceRecord, type WorkspaceRecord } from '../../features/workspace/workspaceApi'
import { useWorkspaceResource } from '../../features/workspace/workspaceHooks'

type SaleRow = WorkspaceRecord & { reference: string; customer: string; total: number; status: string }

const methods = [
  { value: 'CASH', label: 'Cash' },
  { value: 'CARD', label: 'Card' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'MOBILE_MONEY', label: 'Mobile money' },
]

const errorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { error?: string } } }).response?.data?.error
  return message ?? fallback
}

export function PaymentsPage() {
  const client = useQueryClient()
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [saleId, setSaleId] = useState('')
  const [method, setMethod] = useState('CASH')
  const [amount, setAmount] = useState('')
  const [notice, setNotice] = useState('')

  const query = useWorkspaceResource('payments', search)
  const salesQuery = useWorkspaceResource('sales')
  const payments = query.data?.data ?? []
  const allSales = (salesQuery.data?.data ?? []) as SaleRow[]
  const outstanding = allSales.filter((sale) => String(sale.status) !== 'PAID')

  const create = useMutation({
    mutationFn: (values: { saleId: string; method: string; amount: number }) => createWorkspaceRecord('payments', values),
    onSuccess: async (payment) => {
      setFormOpen(false)
      setAmount('')
      setNotice(`Payment ${String(payment.reference)} was recorded.`)
      await Promise.all([
        client.invalidateQueries({ queryKey: ['workspace-resource', 'payments'] }),
        client.invalidateQueries({ queryKey: ['workspace-resource', 'sales'] }),
      ])
    },
  })

  const openForm = () => {
    setSaleId(outstanding[0]?.id ?? '')
    setMethod('CASH')
    setAmount('')
    setNotice('')
    create.reset()
    setFormOpen(true)
  }

  const selectedSale = outstanding.find((sale) => sale.id === saleId)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!saleId) return
    create.mutate({ saleId, method, amount: Number(amount) })
  }

  return <section className="page-section">
    <div className="page-heading">
      <div>
        <p className="eyebrow">WORKSPACE / PAYMENTS</p>
        <h1>Payments</h1>
        <p className="muted">Review payment activity and collect outstanding balances.</p>
      </div>
      <button className="button primary" onClick={openForm}><CreditCard size={16} /> Record payment</button>
    </div>

    {notice && <p className="staff-feedback" role="status"><CheckCircle2 size={15} /> {notice}</p>}

    <section className="card module-card">
      <div className="module-toolbar">
        <div className="table-search">
          <Search size={16} />
          <input placeholder="Search payments..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search payments" />
        </div>
      </div>
      {query.isError
        ? <p className="auth-error">Unable to load payments.</p>
        : query.isLoading
          ? <p className="muted staff-loading">Loading payments...</p>
          : payments.length === 0
            ? <p className="muted staff-loading">{search ? 'No payments match that search.' : 'No payments recorded yet.'}</p>
            : <div className="table-wrap"><table>
                <thead><tr><th>Reference</th><th>Sale</th><th>Method</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>{payments.map((payment) => <tr key={payment.id}>
                  <td className="mono">{String(payment.reference ?? '—')}</td>
                  <td className="mono">{String(payment.saleReference ?? '—')}</td>
                  <td>{String(payment.method ?? '—').replace(/_/g, ' ').toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase())}</td>
                  <td>${Number(payment.amount ?? 0).toFixed(2)}</td>
                  <td><span className="status in-stock">{String(payment.status ?? 'Completed')}</span></td>
                </tr>)}</tbody>
              </table></div>}
    </section>

    {formOpen && <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="payment-modal-title">
        <div className="modal-header">
          <div>
            <h2 id="payment-modal-title">Record a payment</h2>
            <p className="muted">Apply a payment to a sale with an outstanding balance.</p>
          </div>
          <button className="icon-btn" onClick={() => setFormOpen(false)} aria-label="Close"><X size={18} /></button>
        </div>
        {outstanding.length === 0
          ? <div>
              <p className="muted">Every sale is fully paid. A payment can be recorded once a sale has an outstanding balance.</p>
              <div className="modal-footer"><button type="button" className="button secondary" onClick={() => setFormOpen(false)}>Close</button></div>
            </div>
          : <form onSubmit={submit}>
              <div className="form-grid">
                <label className="full">Sale<select required value={saleId} onChange={(event) => setSaleId(event.target.value)}>
                  {outstanding.map((sale) => <option key={sale.id} value={sale.id}>
                    {sale.reference} · {sale.customer} · ${Number(sale.total).toFixed(2)} total
                  </option>)}
                </select></label>
                <label>Method<select value={method} onChange={(event) => setMethod(event.target.value)}>
                  {methods.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select></label>
                <label>Amount (USD)<input required type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" /></label>
              </div>
              {selectedSale && <p className="muted">Sale total: ${Number(selectedSale.total).toFixed(2)}. The payment cannot exceed the outstanding balance.</p>}
              {create.isError && <p className="auth-error" role="alert">{errorMessage(create.error, 'The payment could not be recorded.')}</p>}
              <div className="modal-footer">
                <button type="button" className="button secondary" onClick={() => setFormOpen(false)}>Cancel</button>
                <button className="button primary" disabled={create.isPending}>{create.isPending ? 'Recording…' : 'Record payment'}</button>
              </div>
            </form>}
      </div>
    </div>}
  </section>
}
