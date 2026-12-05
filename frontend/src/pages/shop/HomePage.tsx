import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useCatalog } from '../../features/public/publicHooks'
import { ProductCard } from './ProductCard'

export function HomePage() {
  const { data, isLoading, isError } = useCatalog()
  const products = data?.products ?? []
  const categories = [...new Set(products.map((product) => product.category))]
  const newReleases = products.slice(0, 8)
  const rest = products.slice(8, 16)

  return <>
    <section className="store-hero">
      <img src="/images/editorial/hero.jpg" alt="The new season photographed in Addis Ababa" />
      <div className="store-hero-copy">
        <p className="store-kicker light">Autumn / Winter 2026</p>
        <h1>Boutique<br />Maison</h1>
        <p className="store-hero-text">Shoes and clothing chosen one season at a time. Delivered across Ethiopia, paid with Telebirr, CBE Birr or your bank.</p>
        <div className="store-hero-actions">
          <Link to="/shop" className="store-button invert">Shop now</Link>
          <Link to="/shop?sort=new" className="store-button outline-light">New arrivals</Link>
        </div>
      </div>
    </section>

    <div className="store-marquee">
      {['New season in store', 'Free delivery over Br 5,000', 'Telebirr & CBE Birr', '30-day returns', 'Addis Ababa'].map((item) => <span key={item}>{item}</span>)}
    </div>

    <section className="store-section">
      <div className="store-section-head">
        <h2>New releases</h2>
        <Link to="/shop?sort=new">View all</Link>
      </div>
      {isError
        ? <p className="store-muted">We could not load the collection. Please refresh and try again.</p>
        : isLoading
          ? <p className="store-muted">Loading products…</p>
          : newReleases.length
            ? <div className="store-grid">{newReleases.map((product) => <ProductCard key={product.id} product={product} />)}</div>
            : <p className="store-muted">New pieces are being added — check back shortly.</p>}
    </section>

    <section className="store-banner has-image" style={{ backgroundImage: 'linear-gradient(90deg, rgba(0,0,0,0.86) 0%, rgba(0,0,0,0.62) 45%, rgba(0,0,0,0.1) 100%), url(/images/editorial/sale.jpg)' }}>
      <div>
        <p className="store-kicker light">End of season</p>
        <h2>Up to 40% off<br />last-chance pieces.</h2>
      </div>
      <Link to="/shop" className="store-button invert">Shop the sale</Link>
    </section>

    {categories.length > 0 && <section className="store-section">
      <div className="store-section-head">
        <h2>Shop by category</h2>
        <Link to="/shop">View all</Link>
      </div>
      <div className="store-category-grid">
        {categories.slice(0, 4).map((category, index) => {
          const image = products.find((product) => product.category === category && product.imageUrl)?.imageUrl
          return <Link
            key={category}
            to={`/shop?category=${encodeURIComponent(category)}`}
            className={`store-category ${image ? 'has-image' : `store-category-${(index % 4) + 1}`}`}
            style={image ? { backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.05), rgba(0,0,0,0.55)), url(${image})` } : undefined}
          >
            <span>{category}</span>
            <ArrowRight size={16} />
          </Link>
        })}
      </div>
    </section>}

    {rest.length > 0 && <section className="store-section">
      <div className="store-section-head">
        <h2>Highlights</h2>
        <Link to="/shop">View all</Link>
      </div>
      <div className="store-grid">{rest.map((product) => <ProductCard key={product.id} product={product} />)}</div>
    </section>}

    <section className="store-service">
      <div><b>Telebirr &amp; bank payments</b><p>Checkout with Telebirr, CBE Birr, Awash Birr, a bank transfer or a card — all secured by Chapa.</p></div>
      <div><b>Delivery in Ethiopia</b><p>Addis Ababa in 1–2 days, regional cities in 2–4 days. Free over Br 5,000.</p></div>
      <div><b>30-day returns</b><p>Unworn pieces can be returned within 30 days, in store or by courier.</p></div>
    </section>
  </>
}
