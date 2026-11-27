import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle2, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useCreateProduct, useDeleteProduct, useProducts, useUpdateProduct } from '../../features/products/productHooks'
import type { Product } from '../../features/products/productTypes'

const categories: Product['category'][] = ['Shoes', 'Clothing', 'Accessories', 'Other']

const blankForm = { name: '', sku: '', category: 'Shoes' as Product['category'], price: '', stock: '0' }

const errorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { error?: string } } }).response?.data?.error
  return message ?? fallback
}

export function ProductsPage() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const [search, setSearch] = useState(params.get('search') ?? '')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState(blankForm)
  const [notice, setNotice] = useState('')
  useEffect(() => setSearch(params.get('search') ?? ''), [params])

  const query = useProducts(search)
  const products = query.data?.data ?? []
  const create = useCreateProduct()
  const update = useUpdateProduct()
  const remove = useDeleteProduct()
  const canManage = ['ADMIN', 'MANAGER', 'INVENTORY_STAFF'].includes(user?.role ?? '')
  const saving = create.isPending || update.isPending

  const openForm = (product?: Product) => {
    setEditing(product ?? null)
    setForm(product
      ? {
          name: product.name,
          sku: product.sku,
          category: product.category,
          price: product.price.replace(/[^0-9.]/g, ''),
          stock: String(product.stock),
        }
      : blankForm)
    setNotice('')
    create.reset()
    update.reset()
    setFormOpen(true)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const price = Number(form.price)
    const stock = Number(form.stock)
    if (editing) {
      update.mutate({
        id: editing.id,
        values: { name: form.name.trim(), category: form.category, price, stock },
      }, {
        onSuccess: async (product) => {
          setFormOpen(false)
          setEditing(null)
          setForm(blankForm)
          setNotice(`${product.name} was updated.`)
        },
      })
      return
    }
    create.mutate({
      name: form.name.trim(),
      sku: form.sku.trim().toUpperCase(),
      category: form.category,
      price,
      stock,
    }, {
      onSuccess: (product) => {
        setFormOpen(false)
        setForm(blankForm)
        setNotice(`${product.name} was added to the catalog.`)
      },
    })
  }

  const deleteProduct = (product: Product) => {
    if (!window.confirm(`Remove ${product.name} from the catalog? It will disappear from the storefront and point of sale.`)) return
    setNotice('')
    remove.mutate(product.id, {
      onSuccess: () => setNotice(`${product.name} was removed from the catalog.`),
    })
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditing(null)
  }

  return <section className="page-section">
    <div className="page-heading">
      <div>
        <p className="eyebrow">CATALOG / PRODUCTS</p>
        <h1>Products</h1>
        <p className="muted">Manage your product catalog, pricing and availability.</p>
      </div>
      {canManage && <button className="button primary" onClick={() => openForm()}><Plus size={16} /> Add product</button>}
    </div>

    {notice && <p className="staff-feedback" role="status"><CheckCircle2 size={15} /> {notice}</p>}

    <section className="card module-card">
      <div className="module-toolbar">
        <div className="table-search">
          <Search size={16} />
          <input placeholder="Search products..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search products" />
        </div>
      </div>
      {query.isError
        ? <p className="auth-error">Unable to load products.</p>
        : query.isLoading
          ? <p className="muted staff-loading">Loading products...</p>
          : products.length === 0
            ? <p className="muted staff-loading">{search ? 'No products match that search.' : 'No products yet. Add the first piece to the catalog.'}</p>
            : <div className="table-wrap"><table>
                <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th>{canManage && <th />}</tr></thead>
                <tbody>{products.map((product) => <tr key={product.id}>
                  <td><b>{product.name}</b></td>
                  <td className="mono">{product.sku}</td>
                  <td>{product.category}</td>
                  <td>{product.price}</td>
                  <td>{product.stock}</td>
                  <td><span className={`status ${product.status.toLowerCase().replace(/ /g, '-')}`}>{product.status}</span></td>
                  {canManage && <td>
                    <button className="icon-btn" title="Edit product" aria-label={`Edit ${product.name}`} onClick={() => openForm(product)}><Pencil size={15} /></button>
                    <button className="icon-btn" title="Remove product" aria-label={`Remove ${product.name}`} onClick={() => deleteProduct(product)} disabled={remove.isPending}><Trash2 size={15} /></button>
                  </td>}
                </tr>)}</tbody>
              </table></div>}
      {remove.isError && <p className="auth-error" role="alert">{errorMessage(remove.error, 'The product could not be removed.')}</p>}
    </section>

    {formOpen && <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm() }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="product-modal-title">
        <div className="modal-header">
          <div>
            <h2 id="product-modal-title">{editing ? 'Edit product' : 'Add a product'}</h2>
            <p className="muted">{editing ? 'Changes apply to the storefront and point of sale immediately.' : 'It appears in the storefront and the point of sale immediately.'}</p>
          </div>
          <button className="icon-btn" onClick={closeForm} aria-label="Close"><X size={18} /></button>
        </div>
        <form onSubmit={submit}>
          <div className="form-grid">
            <label className="full">Product name<input required minLength={2} maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Navy wool overshirt" /></label>
            <label>SKU<input required minLength={2} maxLength={40} pattern="[A-Za-z0-9-]+" value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} placeholder="NAVY-OVR-01" disabled={Boolean(editing)} /></label>
            <label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as Product['category'] })}>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select></label>
            <label>Price (USD)<input required type="number" min="0" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="0.00" /></label>
            <label>{editing ? 'Stock on hand' : 'Opening stock'}<input required type="number" min="0" step="1" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} /></label>
          </div>
          {editing && <p className="muted">Stock changes are recorded as an inventory adjustment.</p>}
          {create.isError && <p className="auth-error" role="alert">{errorMessage(create.error, 'The product could not be created. Check the details and try again.')}</p>}
          {update.isError && <p className="auth-error" role="alert">{errorMessage(update.error, 'The product could not be saved. Check the details and try again.')}</p>}
          <div className="modal-footer">
            <button type="button" className="button secondary" onClick={closeForm}>Cancel</button>
            <button className="button primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add product'}</button>
          </div>
        </form>
      </div>
    </div>}
  </section>
}
