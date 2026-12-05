import { useState, type FormEvent } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useCart } from '../../contexts/CartContext'

const navLinks = [
  { label: 'New arrivals', to: '/shop?sort=new' },
  { label: 'Shoes', to: '/shop?category=Shoes' },
  { label: 'T-shirts', to: '/shop?category=T-shirts' },
  { label: 'Shorts', to: '/shop?category=Shorts' },
  { label: 'Shirts', to: '/shop?category=Shirts' },
  { label: 'Trousers', to: '/shop?category=Trousers' },
  { label: 'Shop all', to: '/shop' },
]

export function ShopLayout() {
  const { user } = useAuth()
  const { count } = useCart()
  const navigate = useNavigate()
  const location = useLocation()
  const [query, setQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  const search = (event: FormEvent) => {
    event.preventDefault()
    const term = query.trim()
    navigate(term ? `/shop?q=${encodeURIComponent(term)}` : '/shop')
    setMenuOpen(false)
    setSearchOpen(false)
  }

  const firstName = user?.name?.split(' ')[0]
  const accountPath = user?.role === 'CUSTOMER' || !user ? '/account' : '/dashboard'
  const selectedCategory = new URLSearchParams(location.search).get('category')
  const lookingAtNew = location.pathname === '/shop' && new URLSearchParams(location.search).get('sort') === 'new'

  const isActive = (to: string) => {
    if (to === '/shop?sort=new') return lookingAtNew
    if (to.includes('category=')) return selectedCategory === decodeURIComponent(to.split('category=')[1] ?? '')
    return location.pathname === '/shop' && !selectedCategory && !lookingAtNew
  }

  return <div className="store">
    <div className="store-announcement">
      <span>Free delivery over Br 5,000</span>
      <span>Telebirr · CBE Birr · Awash Birr · Bank · Card</span>
      <span>Addis Ababa, Ethiopia</span>
    </div>

    <header className="store-header">
      <button className="store-menu-toggle" aria-label="Open menu" onClick={() => setMenuOpen(true)}><Menu size={20} /></button>
      <Link to="/" className="store-logo">Boutique<span>Maison</span></Link>
      <div className="store-actions">
        <button className="store-icon-button" aria-label="Search" onClick={() => setSearchOpen(!searchOpen)}><Search size={19} /></button>
        {user
          ? <Link to={accountPath} className="store-account"><User size={19} /><span>{firstName ?? 'Account'}</span></Link>
          : <Link to="/login" className="store-account"><User size={19} /><span>Sign in</span></Link>}
        <Link to="/cart" className="store-cart" aria-label={`Bag, ${count} items`}>
          <ShoppingBag size={20} />
          {count > 0 && <span className="store-cart-count">{count}</span>}
        </Link>
      </div>
      {searchOpen && <form className="store-search store-search-open" onSubmit={search}>
        <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" aria-label="Search products" />
        <button type="submit" aria-label="Submit search"><Search size={16} /></button>
      </form>}
    </header>

    <nav className="store-nav" aria-label="Collections">
      {navLinks.map((link) => <Link key={link.label} to={link.to} className={isActive(link.to) ? 'active' : undefined}>{link.label}</Link>)}
    </nav>

    {menuOpen && <div className="store-mobile-nav">
      <div className="store-mobile-head"><span className="store-logo">Boutique</span><button aria-label="Close menu" onClick={() => setMenuOpen(false)}><X size={22} /></button></div>
      {navLinks.map((link) => <Link key={link.label} to={link.to} onClick={() => setMenuOpen(false)}>{link.label}</Link>)}
      <Link to={user ? accountPath : '/login'} onClick={() => setMenuOpen(false)}>{user ? 'My account' : 'Sign in'}</Link>
      <Link to="/cart" onClick={() => setMenuOpen(false)}>Your bag ({count})</Link>
    </div>}

    <Outlet />

    <footer className="store-footer">
      <div className="store-footer-brand">
        <Link to="/" className="store-logo">Boutique</Link>
        <p>110 Bole Road<br />Addis Ababa, Ethiopia</p>
        <p>Mon–Sat 10:00–20:00<br />+251 11 555 0100</p>
      </div>
      <div className="store-footer-links">
        <b>Shop</b>
        <Link to="/shop">All products</Link>
        <Link to="/shop?sort=new">New arrivals</Link>
        <Link to="/shop?category=Shoes">Shoes</Link>
        <Link to="/cart">Your bag</Link>
      </div>
      <div className="store-footer-links">
        <b>Help</b>
        <Link to="/shop">Shipping &amp; returns</Link>
        <Link to="/account">Track my order</Link>
        <Link to="/forgot-password">Reset password</Link>
        <Link to="/login">{user ? 'Account' : 'Sign in'}</Link>
      </div>
      <form className="store-footer-newsletter" onSubmit={(event) => event.preventDefault()}>
        <b>Stay in the know</b>
        <p>New drops and quiet offers, once a month.</p>
        <div><input type="email" required placeholder="Email address" aria-label="Email address" /><button type="submit">Join</button></div>
      </form>
      <p className="store-footer-note">© {new Date().getFullYear()} Boutique Maison. Telebirr, CBE Birr, Awash Birr, bank transfer and card payments are processed by Chapa.</p>
    </footer>
  </div>
}
