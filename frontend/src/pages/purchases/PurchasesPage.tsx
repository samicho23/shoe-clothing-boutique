import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, PackageCheck, Plus, Search, Trash2, X } from 'lucide-react'
import { useCreateWorkspaceRecord, useWorkspaceResource } from '../../features/workspace/workspaceHooks'
import type { WorkspaceRecord } from '../../features/workspace/workspaceApi'
import { receivePurchase } from '../../features/purchases/purchaseApi'

type SupplierRow = WorkspaceRecord & { name: string }
type InventoryRow = WorkspaceRecord & { product: string; sku: string; available: number }
type Line = { variantId: string; quantity: string; unitCost: string }

const blankLine: Line = { variantId: '', quantity: '1', unitCost: '' }

const errorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { error?: string } } }).response?.data?.error
  return message ?? fallback
}

const statusLabel = (status: string) => ({
  DRAFT: 'Draft',
  ORDERED: 'Ordered',
  PARTIALLY_RECEIVED: 'Partially received',
  RECEIVED: 'Received',
  CANCELLED: 'Cancelled',
}[status] ?? status)

export function PurchasesPage() {
  const client = useQueryClient()
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [supplierId, setSupplierId] = useState('')
  const [lines, setLines] = useState<Line[]>([blankLine])
  const [notice, setNotice] = useState('')

  const query = useWorkspaceResource('purchases', search)
  const suppliersQuery = useWorkspaceResource('suppliers')
  const inventoryQuery = useWorkspaceResource('inventory')
  const purchases = query.data?.data ?? []
  const suppliers = (suppliersQuery.data?.data ?? []) as SupplierRow[]
  const inventory = (inventoryQuery.data?.data ?? []) as InventoryRow[]

  const create = useCreateWorkspaceRecord('purchases')
  const receive = useMutation({
    mutationFn: receivePurchase,
    onSuccess: async (purchase) => {
      setNotice(`${purchase.reference} received — stock levels updated.`)
      await Promise.all([
        client.invalidateQueries({ queryKey: ['workspace-resource', 'purchases'] }),
        client.invalidateQueries({ queryKey: ['workspace-resource', 'inventory'] }),
        client.invalidateQueries({ queryKey: ['products'] }),
        client.invalidateQueries({ queryKey: ['pos-catalog'] }),
        client.invalidateQueries({ queryKey: ['public-catalog'] }),
      ])
    },
  })

  const openForm = () => {
    setSupplierId(suppliers[0]?.id ?? '')
    setLines([{ ...blankLine, variantId: inventory[0]?.id ?? '', unitCost: '' }])
    setNotice('')
    create.reset()
    setFormOpen(true)
  }

  const updateLine = (index: number, patch: Partial<Line>) => {
    setLines((current) => current.map((line, position) => position === index ? { ...line, ...patch } : line))
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const items = lines
      .filter((line) => line.variantId)
      .map((line) => ({ variantId: line.variantId, quantity: Number(line.quantity), unitCost: Number(line.unitCost) }))
    if (!supplierId || items.length === 0) return
    create.mutate({ supplierId, items }, {
      onSuccess: (record) => {
        setFormOpen(false)
        setLines([blankLine])
        setNotice(`${String(record.reference)} was created as an ordered purchase.`)
      },
    })
  }

  return <section className="page-section">
    <div className="page-heading">
      <div>
        <p className="eyebrow">WORKSPACE / PURCHASES</p>
        <h1>Purchases</h1>
        <p className="muted">Manage supplier orders and receiving.</p>
      </div>
      <button className="button primary" onClick={openForm} disabled={suppliers.length === 0 || inventory.length === 0}>
        <Plus size={16} /> New purchase
      </button>
    </div>

    {notice && <p className="staff-feedback" role="status"><CheckCircle2 size={15} /> {notice}</p>}
    {suppliers.length === 0 && <p className="muted">Add a supplier before creating a purchase order.</p>}
    {inventory.length === 0 && <p className="muted">Add a product before creating a purchase order.</p>}

    <section className="card module-card">
      <div className="module-toolbar">
        <div className="table-search">
          <Search size={16} />
          <input placeholder="Search purchases..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search purchases" />
        </div>
      </div>
      {query.isError
        ? <p className="auth-error">Unable to load purchases.</p>
        : query.isLoading
          ? <p className="muted staff-loading">Loading purchases...</p>
          : purchases.length === 0
            ? <p className="muted staff-loading">{search ? 'No purchases match that search.' : 'No purchase orders yet. Create the first supplier order.'}</p>
            : <div className="table-wrap"><table>
                <thead><tr><th>Reference</th><th>Supplier</th><th>Items</th><th>Total</th><th>Status</th><th /></tr></thead>
                <tbody>{purchases.map((purchase) => <tr key={purchase.id}>
                  <td className="mono">{String(purchase.reference)}</td>
                  <td>{String(purchase.supplier ?? '—')}</td>
                  <td>{String(purchase.items ?? '—')}</td>
                  <td>${Number(purchase.total ?? 0).toFixed(2)}</td>
                  <td><span className={`status ${statusLabel(String(purchase.status)).toLowerCase().replace(/ /g, '-')}`}>{statusLabel(String(purchase.status))}</span></td>
                  <td>{['RECEIVED', 'CANCELLED'].includes(String(purchase.status))
                    ? null
                    : <button className="button secondary small" onClick={() => receive.mutate(purchase.id)} disabled={receive.isPending}>
                        <PackageCheck size={15} /> Receive
                      </button>}</td>
                </tr>)}</tbody>
              </table></div>}
      {receive.isError && <p className="auth-error" role="alert">{errorMessage(receive.error, 'The purchase could not be received.')}</p>}
    </section>

    {formOpen && <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}
    >
      <div className="modal wide" role="dialog" aria-modal="true" aria-labelledby="purchase-modal-title">
        <div className="modal-header">
          <div>
            <h2 id="purchase-modal-title">New purchase order</h2>
            <p className="muted">Order stock from a supplier. Receiving the order adds it to inventory.</p>
          </div>
          <button className="icon-btn" onClick={() => setFormOpen(false)} aria-label="Close"><X size={18} /></button>
        </div>
        <form onSubmit={submit}>
          <div className="form-grid">
            <label className="full">Supplier<select required value={supplierId} onChange={(event) => setSupplierId(event.target.value)}>
              <option value="" disabled>Select a supplier</option>
              {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
            </select></label>
          </div>
          <div className="purchase-lines">
            <div className="purchase-line-head"><span>Product</span><span>Quantity</span><span>Unit cost</span><span /></div>
            {lines.map((line, index) => <div className="purchase-line" key={index}>
              <select required value={line.variantId} onChange={(event) => updateLine(index, { variantId: event.target.value })} aria-label={`Product for line ${index + 1}`}>
                <option value="" disabled>Select a product</option>
                {inventory.map((item) => <option key={item.id} value={item.id}>{item.product} · {item.sku}</option>)}
              </select>
              <input required type="number" min="1" step="1" value={line.quantity} onChange={(event) => updateLine(index, { quantity: event.target.value })} aria-label={`Quantity for line ${index + 1}`} />
              <input required type="number" min="0" step="0.01" value={line.unitCost} onChange={(event) => updateLine(index, { unitCost: event.target.value })} placeholder="0.00" aria-label={`Unit cost for line ${index + 1}`} />
              <button type="button" className="icon-btn" onClick={() => setLines((current) => current.length === 1 ? current : current.filter((_, position) => position !== index))} aria-label={`Remove line ${index + 1}`} disabled={lines.length === 1}><Trash2 size={15} /></button>
            </div>)}
            <button type="button" className="button secondary" onClick={() => setLines((current) => [...current, { ...blankLine, variantId: inventory[0]?.id ?? '' }])}><Plus size={15} /> Add line</button>
          </div>
          {create.isError && <p className="auth-error" role="alert">{errorMessage(create.error, 'The purchase order could not be created.')}</p>}
          <div className="modal-footer">
            <button type="button" className="button secondary" onClick={() => setFormOpen(false)}>Cancel</button>
            <button className="button primary" disabled={create.isPending}>{create.isPending ? 'Creating…' : 'Create purchase order'}</button>
          </div>
        </form>
      </div>
    </div>}
  </section>
}
