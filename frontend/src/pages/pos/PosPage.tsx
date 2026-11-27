import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Minus, Plus, Receipt, Search, ShoppingBag, Trash2 } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useDebounce } from '../../hooks/useDebounce'
import {
  completeSale,
  getPosCatalog,
  type CompletedSale,
  type PaymentMethod,
} from '../../features/sales/salesApi'
import { formatCurrency } from '../../utils/formatCurrency'

type CartLine = {
  variantId: string
  productName: string
  sku: string
  size?: string | null
  color?: string | null
  unitPrice: number
  quantity: number
  stock: number
}

const paymentMethods: Array<{ value: PaymentMethod; label: string }> = [
  { value: 'CASH', label: 'Cash' },
  { value: 'CARD', label: 'Card' },
  { value: 'MOBILE_MONEY', label: 'Mobile money' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
]

const requestError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { error?: string } } }).response?.data?.error
  return message ?? fallback
}

export function PosPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const catalog = useQuery({ queryKey: ['pos-catalog'], queryFn: getPosCatalog, staleTime: 30_000 })
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 200)
  const [cart, setCart] = useState<CartLine[]>([])
  const [discount, setDiscount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH')
  const [customer, setCustomer] = useState({ name: '', phone: '' })
  const [receipt, setReceipt] = useState<CompletedSale | null>(null)
  const [error, setError] = useState('')

  const products = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()
    const list = catalog.data ?? []
    if (!term) return list
    return list.filter((product) => (
      product.name.toLowerCase().includes(term)
      || product.category.toLowerCase().includes(term)
      || product.variants.some((variant) => variant.sku.toLowerCase().includes(term))
    ))
  }, [catalog.data, debouncedSearch])

  const subtotal = Math.round(cart.reduce((total, line) => total + line.unitPrice * line.quantity, 0) * 100) / 100
  const discountValue = Math.min(Math.max(Number(discount) || 0, 0), subtotal)
  const total = Math.round((subtotal - discountValue) * 100) / 100
  const itemCount = cart.reduce((count, line) => count + line.quantity, 0)

  const sale = useMutation({
    mutationFn: completeSale,
    onSuccess: async (completed) => {
      setReceipt(completed)
      setCart([])
      setDiscount('')
      setCustomer({ name: '', phone: '' })
      setError('')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['pos-catalog'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] }),
        queryClient.invalidateQueries({ queryKey: ['workspace-resource'] }),
      ])
    },
    onError: (mutationError) => setError(requestError(mutationError, 'The sale could not be completed. Please try again.')),
  })

  const addVariant = (productName: string, variant: { id: string; sku: string; size?: string | null; color?: string | null; price: number; quantity: number }) => {
    setError('')
    setCart((current) => {
      const existing = current.find((line) => line.variantId === variant.id)
      if (existing) {
        return current.map((line) => line.variantId === variant.id
          ? { ...line, quantity: Math.min(line.quantity + 1, line.stock) }
          : line)
      }
      return [...current, {
        variantId: variant.id,
        productName,
        sku: variant.sku,
        size: variant.size,
        color: variant.color,
        unitPrice: variant.price,
        quantity: 1,
        stock: variant.quantity,
      }]
    })
  }

  const changeQuantity = (variantId: string, delta: number) => {
    setCart((current) => current
      .map((line) => line.variantId === variantId
        ? { ...line, quantity: Math.min(Math.max(line.quantity + delta, 0), line.stock) }
        : line)
      .filter((line) => line.quantity > 0))
  }

  const submit = () => {
    if (!cart.length || sale.isPending) return
    setError('')
    sale.mutate({
      items: cart.map((line) => ({ variantId: line.variantId, quantity: line.quantity })),
      paymentMethod,
      discount: discountValue,
      customerName: customer.name.trim() || undefined,
      customerPhone: customer.phone.trim() || undefined,
    })
  }

  if (receipt) {
    return <section className="page-section pos-page">
      <div className="pos-receipt">
        <div className="pos-receipt-icon"><Check size={26} /></div>
        <p className="eyebrow">SALE COMPLETE</p>
        <h1>Receipt {receipt.reference}</h1>
        <p className="muted">
          {new Date(receipt.createdAt).toLocaleString()} · {receipt.customer} · {receipt.cashier}
        </p>
        <div className="pos-receipt-lines">
          {receipt.items.map((line) => (
            <div key={line.variantId}>
              <span>{line.quantity} × {line.productName}{line.size ? ` (${line.size})` : ''}</span>
              <strong>{formatCurrency(line.lineTotal)}</strong>
            </div>
          ))}
        </div>
        <div className="pos-receipt-totals">
          <div><span>Subtotal</span><strong>{formatCurrency(receipt.subtotal)}</strong></div>
          {receipt.discount > 0 && <div><span>Discount</span><strong>−{formatCurrency(receipt.discount)}</strong></div>}
          <div className="total"><span>Paid by {receipt.paymentMethod.replace('_', ' ').toLowerCase()}</span><strong>{formatCurrency(receipt.total)}</strong></div>
        </div>
        <div className="pos-receipt-actions">
          <button className="button primary" onClick={() => setReceipt(null)}><ShoppingBag size={16} /> New sale</button>
          <a className="button secondary" href="/sales">View sales history</a>
        </div>
      </div>
    </section>
  }

  return <section className="page-section pos-page">
    <div className="page-heading">
      <div>
        <p className="eyebrow">OPERATIONS / POINT OF SALE</p>
        <h1>Point of sale</h1>
        <p className="muted">Ring up an in-store sale, take payment and update stock instantly.</p>
      </div>
      <div className="heading-actions">
        <a className="button secondary" href="/sales"><Receipt size={16} /> Sales history</a>
      </div>
    </div>

    <div className="pos-layout">
      <section className="card module-card pos-catalog">
        <div className="pos-toolbar">
          <div className="table-search pos-search">
            <Search size={16} />
            <input
              placeholder="Search by product, category or SKU..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search the catalog"
            />
          </div>
          <span className="pos-count">{products.length} products</span>
        </div>

        {catalog.isLoading
          ? <p className="muted pos-loading">Loading the catalog…</p>
          : catalog.isError
            ? <p className="auth-error">The catalog could not be loaded. Refresh the page to try again.</p>
            : products.length === 0
              ? <p className="muted pos-loading">No products match that search.</p>
              : <div className="pos-grid">
                  {products.map((product) => <article className="pos-tile" key={product.id}>
                    <div className="pos-tile-media">
                      {product.imageUrl
                        ? <img src={product.imageUrl} alt={product.name} loading="lazy" />
                        : <span aria-hidden="true">{product.name.slice(0, 1)}</span>}
                      <small>{product.category}</small>
                    </div>
                    <div className="pos-tile-body">
                      <strong>{product.name}</strong>
                      <small>from {formatCurrency(Math.min(...product.variants.map((variant) => variant.price)))}</small>
                      <div className="pos-sizes">
                        {product.variants.map((variant) => {
                          const inCart = cart.find((line) => line.variantId === variant.id)
                          return <button
                            key={variant.id}
                            type="button"
                            className={inCart ? 'pos-size selected' : 'pos-size'}
                            onClick={() => addVariant(product.name, variant)}
                            title={`${variant.sku} · ${variant.quantity} in stock`}
                          >
                            {variant.size ?? 'One size'}
                            <span>{variant.quantity}</span>
                          </button>
                        })}
                      </div>
                    </div>
                  </article>)}
                </div>}
      </section>

      <aside className="card pos-cart">
        <div className="pos-cart-head">
          <h2>Current sale</h2>
          <span>{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
        </div>

        {cart.length === 0
          ? <div className="cart-empty">
              <ShoppingBag size={22} />
              <p>Select a size to add a piece to this sale.</p>
            </div>
          : <ul className="pos-lines">
              {cart.map((line) => <li key={line.variantId}>
                <div className="pos-line-info">
                  <strong>{line.productName}</strong>
                  <small>{[line.size, line.color, line.sku].filter(Boolean).join(' · ')}</small>
                </div>
                <div className="pos-qty">
                  <button type="button" onClick={() => changeQuantity(line.variantId, -1)} aria-label={`Remove one ${line.productName}`}><Minus size={13} /></button>
                  <span>{line.quantity}</span>
                  <button type="button" onClick={() => changeQuantity(line.variantId, 1)} disabled={line.quantity >= line.stock} aria-label={`Add one ${line.productName}`}><Plus size={13} /></button>
                </div>
                <b>{formatCurrency(line.unitPrice * line.quantity)}</b>
                <button type="button" className="pos-remove" onClick={() => setCart((current) => current.filter((entry) => entry.variantId !== line.variantId))} aria-label={`Remove ${line.productName}`}><Trash2 size={14} /></button>
              </li>)}
            </ul>}

        <div className="pos-customer">
          <label>Customer name <span>optional</span><input value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} placeholder="Walk-in customer" /></label>
          <label>Phone <span>optional</span><input value={customer.phone} onChange={(event) => setCustomer({ ...customer, phone: event.target.value })} placeholder="+1 555 010 2030" /></label>
        </div>

        <div className="pos-payment">
          <span className="pos-label">Payment method</span>
          <div className="pos-pay-options">
            {paymentMethods.map((method) => <button
              key={method.value}
              type="button"
              className={paymentMethod === method.value ? 'active' : ''}
              onClick={() => setPaymentMethod(method.value)}
            >{method.label}</button>)}
          </div>
        </div>

        <div className="pos-totals">
          <div><span>Subtotal</span><strong>{formatCurrency(subtotal)}</strong></div>
          <label className="pos-discount">Discount
            <input type="number" min="0" step="0.01" value={discount} onChange={(event) => setDiscount(event.target.value)} placeholder="0.00" />
          </label>
          <div className="total"><span>Total due</span><strong>{formatCurrency(total)}</strong></div>
        </div>

        {error && <p className="auth-error" role="alert">{error}</p>}
        <button
          className="button primary full-width pos-complete"
          disabled={!cart.length || sale.isPending}
          onClick={submit}
        >{sale.isPending ? 'Completing sale…' : `Complete sale · ${formatCurrency(total)}`}</button>
        <p className="pos-cashier">Signed in as {user?.name ?? 'Cashier'} · stock updates automatically</p>
      </aside>
    </div>
  </section>
}
