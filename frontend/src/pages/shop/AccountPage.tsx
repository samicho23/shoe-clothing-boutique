import { Link, useNavigate } from 'react-router-dom'
import { LogOut, Package } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useMyOrders } from '../../features/public/publicHooks'
import { formatCurrency } from '../../utils/formatCurrency'

export function AccountPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const orders = useMyOrders()

  if (!user) return null

  const firstName = user.name.split(' ')[0]
  const list = orders.data ?? []
  const signOut = () => {
    logout()
    navigate('/', { replace: true })
  }

  return <section className="store-section store-account-page">
    <div className="store-account-head">
      <div>
        <p className="store-kicker">My account</p>
        <h1>Hello, {firstName}.</h1>
        <p className="store-muted">Signed in as {user.email}.</p>
      </div>
      <button className="store-button ghost" onClick={signOut}><LogOut size={16} /> Sign out</button>
    </div>

    <div className="store-account-grid">
      <section className="store-account-orders">
        <h2>Your orders</h2>
        {orders.isLoading
          ? <p className="store-muted">Loading your orders…</p>
          : orders.isError
            ? <p className="store-error" role="alert">We could not load your orders. Please refresh the page.</p>
            : list.length === 0
              ? <div className="store-account-empty">
                  <Package size={22} />
                  <p>No orders yet. When you place one, it will appear here with its delivery status.</p>
                  <Link to="/shop" className="store-button">Browse the collection</Link>
                </div>
              : <ul className="store-order-list">
                  {list.map((order) => {
                    const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0)
                    return <li key={order.id}>
                      <div className="store-order-top">
                        <div>
                          <b>{order.reference}</b>
                          <small>{new Date(order.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })} · {itemCount} {itemCount === 1 ? 'item' : 'items'}</small>
                        </div>
                        <span className={`store-order-status ${order.status.toLowerCase()}`}>{order.status.charAt(0)}{order.status.slice(1).toLowerCase()}</span>
                        <b>{formatCurrency(order.total)}</b>
                      </div>
                      <p className="store-muted">{order.items.map((item) => `${item.quantity} × ${item.productName}${item.size ? ` (${item.size})` : ''}`).join(' · ')}</p>
                      <p className="store-muted">{order.address}, {order.city}</p>
                    </li>
                  })}
                </ul>}
      </section>

      <aside className="store-cart-summary">
        <h2>Account details</h2>
        <dl>
          <div><dt>Name</dt><dd>{user.name}</dd></div>
          <div><dt>Email</dt><dd>{user.email}</dd></div>
        </dl>
        <Link to="/shop" className="store-button ghost">Continue shopping</Link>
      </aside>
    </div>
  </section>
}
