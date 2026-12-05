import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, Check, Lock, ShieldCheck } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../contexts/AuthContext'
import { useCart } from '../../contexts/CartContext'
import {
  getPaymentConfig,
  placeOrder,
  startOrderPayment,
  type OrderInput,
  type PaymentProvider,
  type PlacedOrder,
} from '../../features/public/publicApi'
import { useShippingRules } from '../../features/public/publicHooks'
import { formatCurrency } from '../../utils/formatCurrency'
import { Loading } from '../../components/common/Loading'

type PaymentOption = {
  id: PaymentProvider['id'] | 'cash'
  label: string
  hint: string
  method: OrderInput['paymentMethod']
}

const paymentOptions: PaymentOption[] = [
  { id: 'telebirr', label: 'Telebirr', hint: 'Ethio Telecom wallet', method: 'MOBILE_MONEY' },
  { id: 'cbebirr', label: 'CBE Birr', hint: 'Commercial Bank of Ethiopia', method: 'MOBILE_MONEY' },
  { id: 'awashbirr', label: 'Awash Birr', hint: 'Awash Bank wallet', method: 'MOBILE_MONEY' },
  { id: 'bank', label: 'Bank transfer', hint: 'CBE · Awash · Dashen · Abyssinia', method: 'BANK_TRANSFER' },
  { id: 'card', label: 'Card', hint: 'Visa or Mastercard', method: 'CARD' },
  { id: 'cash', label: 'Pay on delivery', hint: 'Cash when your order arrives', method: 'CASH' },
]

const modeLabel: Record<string, string> = {
  live: 'Live payments',
  test: 'Chapa test mode',
  demo: 'Demo mode · no money moves',
}

export function CheckoutPage() {
  const { user, isLoading } = useAuth()
  const { items, subtotal, clear } = useCart()
  const { data: rules } = useShippingRules()
  const { data: paymentConfig } = useQuery({ queryKey: ['public-payment-config'], queryFn: getPaymentConfig, staleTime: 300_000 })
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [form, setForm] = useState<OrderInput>({
    items: [],
    customerName: user?.name ?? '',
    phoneNumber: '',
    address: '',
    city: '',
    note: '',
    paymentMethod: 'MOBILE_MONEY',
  })
  const [option, setOption] = useState(paymentOptions[0])
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [placed, setPlaced] = useState<PlacedOrder | null>(null)

  if (isLoading) return <Loading />
  if (!user) return <Navigate to="/login?next=/checkout" replace />

  const threshold = rules?.freeShippingThreshold ?? 5000
  const flatFee = rules?.flatShippingFee ?? 250
  const shippingFee = subtotal >= threshold ? 0 : flatFee
  const total = Math.round((subtotal + shippingFee) * 100) / 100
  const paysOnline = option.method !== 'CASH'

  if (placed) return <section className="store-section store-missing store-confirmation">
    <div className="store-confirm-icon"><Check size={26} /></div>
    <p className="store-kicker">Order {placed.reference}</p>
    <h1>Thank you, {placed.customerName.split(' ')[0]}.</h1>
    <p className="store-muted">We&apos;re preparing your order for delivery to {placed.address}, {placed.city}. A confirmation has been saved to your account.</p>
    <dl className="store-confirm-summary">
      {placed.items.map((item) => <div key={item.variantId}><dt>{item.quantity} × {item.productName}{item.size ? ` (${item.size})` : ''}</dt><dd>{formatCurrency(item.lineTotal)}</dd></div>)}
      <div><dt>Shipping</dt><dd>{placed.shippingFee === 0 ? 'Free' : formatCurrency(placed.shippingFee)}</dd></div>
      <div className="total"><dt>Total due on delivery</dt><dd>{formatCurrency(placed.total)}</dd></div>
    </dl>
    <div className="store-confirm-actions">
      <Link to="/shop" className="store-button">Keep shopping</Link>
      <Link to="/account" className="store-button ghost">View your orders</Link>
    </div>
  </section>

  if (items.length === 0) return <section className="store-section store-missing">
    <p className="store-kicker">Checkout</p>
    <h1>Your bag is empty.</h1>
    <p className="store-muted">Add a piece to your bag before checking out.</p>
    <Link to="/shop" className="store-button">Browse the collection <ArrowRight size={16} /></Link>
  </section>

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const order = await placeOrder({
        ...form,
        paymentMethod: option.method,
        items: items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
        note: form.note?.trim() || undefined,
      })
      clear()
      await queryClient.invalidateQueries({ queryKey: ['public-catalog'] })
      await queryClient.invalidateQueries({ queryKey: ['my-orders'] })
      if (!paysOnline) {
        setPlaced(order)
        return
      }
      const session = await startOrderPayment(order.reference, option.method, option.id === 'cash' ? undefined : option.id)
      window.location.assign(session.checkoutUrl)
    } catch (requestError) {
      const message = (requestError as { response?: { data?: { error?: string } } }).response?.data?.error
      setError(message ?? 'We could not start your payment. Please check your details and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return <section className="store-section store-checkout">
    <button className="store-back" onClick={() => navigate('/cart')}>← Back to bag</button>
    <div className="store-checkout-layout">
      <form className="store-checkout-form" onSubmit={submit}>
        <p className="store-kicker">Secure checkout</p>
        <h1>Delivery details</h1>
        <p className="store-muted">Signed in as {user.email ?? user.name}.</p>
        <div className="store-form-grid">
          <label>Full name<input required minLength={2} value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value })} /></label>
          <label>Phone number<input required type="tel" minLength={7} value={form.phoneNumber} onChange={(event) => setForm({ ...form, phoneNumber: event.target.value })} placeholder="09 12 34 56 78" /></label>
          <label className="full">Street address<input required minLength={5} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="Bole Road, House 214" /></label>
          <label>City<input required minLength={2} value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} placeholder="Addis Ababa" /></label>
          <label>Order note (optional)<input value={form.note ?? ''} maxLength={500} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="Call before delivery" /></label>
        </div>

        <fieldset className="store-payment">
          <legend>Payment method</legend>
          <div className="store-payment-options">
            {paymentOptions.map((entry) => <label key={entry.id} className={option.id === entry.id ? 'active' : ''}>
              <input
                type="radio"
                name="paymentMethod"
                value={entry.id}
                checked={option.id === entry.id}
                onChange={() => setOption(entry)}
              />
              <span>
                <b>{entry.label}</b>
                <small>{entry.hint}</small>
              </span>
            </label>)}
          </div>
          <p className="store-payment-note">
            {paysOnline
              ? 'You will be redirected to Chapa’s secure page to approve the payment with your wallet, bank app or card.'
              : 'Pay the courier in cash when your order arrives.'}
          </p>
          <p className="store-payment-mode"><ShieldCheck size={14} /> {modeLabel[paymentConfig?.mode ?? 'demo']}</p>
        </fieldset>

        {error && <p className="store-error" role="alert">{error}</p>}
        <button className="store-button store-add" disabled={submitting}>
          <Lock size={16} /> {submitting ? 'Placing order…' : paysOnline ? `Pay ${formatCurrency(total)}` : `Place order · ${formatCurrency(total)}`}
        </button>
      </form>

      <aside className="store-cart-summary">
        <h2>Your order</h2>
        <ul className="store-checkout-items">
          {items.map((item) => <li key={item.variantId}>
            <div className="store-cart-thumb small">{item.imageUrl ? <img src={item.imageUrl} alt={item.name} /> : <span aria-hidden="true">{item.name.slice(0, 1).toUpperCase()}</span>}</div>
            <div><b>{item.name}</b><small>{[item.quantity, item.size, item.color].filter(Boolean).join(' × ')}</small></div>
            <span>{formatCurrency(item.unitPrice * item.quantity)}</span>
          </li>)}
        </ul>
        <dl>
          <div><dt>Subtotal</dt><dd>{formatCurrency(subtotal)}</dd></div>
          <div><dt>Shipping</dt><dd>{shippingFee === 0 ? 'Free' : formatCurrency(shippingFee)}</dd></div>
          <div className="total"><dt>Total</dt><dd>{formatCurrency(total)}</dd></div>
        </dl>
      </aside>
    </div>
  </section>
}
