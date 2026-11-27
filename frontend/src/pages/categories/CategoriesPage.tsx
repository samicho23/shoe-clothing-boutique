import { useQuery } from '@tanstack/react-query'
import { RefreshCw, Search, Tag } from 'lucide-react'
import { useMemo, useState } from 'react'
import { getCategories } from '../../features/categories/categoryApi'

export function CategoriesPage() {
  const [search, setSearch] = useState('')
  const query = useQuery({ queryKey: ['fake-store-categories'], queryFn: getCategories })
  const categories = useMemo(() => {
    const term = search.trim().toLowerCase()
    return (query.data ?? []).filter((category) => category.name.toLowerCase().includes(term))
  }, [query.data, search])

  return <section className="page-section">
    <div className="page-heading">
      <div>
        <p className="eyebrow">WORKSPACE / CATEGORIES</p>
        <h1>Categories</h1>
        <p className="muted">Browse product categories from Fake Store API.</p>
      </div>
      <button className="button secondary" onClick={() => query.refetch()} disabled={query.isFetching}>
        <RefreshCw size={16} />{query.isFetching ? 'Refreshing...' : 'Refresh'}
      </button>
    </div>

    <section className="card module-card">
      <div className="module-toolbar">
        <div className="table-search"><Search size={16} /><input placeholder="Search categories..." value={search} onChange={(event) => setSearch(event.target.value)} /></div>
      </div>
      {query.isError
        ? <p className="auth-error">Unable to load categories from Fake Store API. Check your connection and try again.</p>
        : query.isLoading
          ? <p className="muted">Loading categories...</p>
          : categories.length === 0
            ? <p className="muted">No categories found.</p>
            : <div className="category-grid">{categories.map((category, index) => <article className="category-card" key={category.name}>
              <div className={`category-image ${['shoes', 'clothing', 'accessories', 'bags'][index % 4]}`} style={category.image ? { backgroundImage: `linear-gradient(180deg, transparent, #17203399), url("${category.image}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
                {!category.image && <Tag size={32} />}
              </div>
              <div className="category-card-body"><div><h3>{category.name}</h3><p>{category.productCount} {category.productCount === 1 ? 'product' : 'products'}</p></div></div>
            </article>)}</div>}
    </section>
  </section>
}
