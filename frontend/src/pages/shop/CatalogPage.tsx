import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useCatalog } from '../../features/public/publicHooks'
import { getCategories } from '../../features/categories/categoryApi'
import {
  collectionDetails,
  collectionGallery,
  collectionImages,
  collectionStyles,
  collectionTerms,
  groupMatches,
  matchesCollection,
  productSearchText,
} from '../../features/public/collections'
import { ProductCard } from './ProductCard'

const sortOptions = [
  { value: 'new', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'name', label: 'Name A–Z' },
]

export function CatalogPage() {
  const { data, isLoading, isError } = useCatalog()
  const { data: fakeCategories } = useQuery({ queryKey: ['fake-store-categories'], queryFn: getCategories })
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  const style = params.get('style') ?? ''
  const detail = params.get('detail') ?? ''
  const sort = params.get('sort') ?? 'new'

  const products = data?.products ?? []
  const categories = useMemo(() => [...new Set(products.map((product) => product.category))], [products])
  const isCollection = Boolean(collectionTerms[category])
  const isNewArrivals = params.get('sort') === 'new' && !category && !query

  const inCollection = useMemo(
    () => products.filter((product) => matchesCollection(product, category)),
    [products, category],
  )

  const styles = useMemo(() => {
    if (!isCollection) return []
    return (collectionStyles[category] ?? [])
      .map((group) => ({ ...group, count: inCollection.filter((product) => groupMatches(group, productSearchText(product))).length }))
      .filter((group) => group.count > 0)
  }, [category, inCollection, isCollection])

  const styleFilter = styles.find((group) => group.label === style)

  const detailAxis = collectionDetails[category]

  const details = useMemo(() => {
    if (!detailAxis) return []
    const scope = detailAxis.scope
    const pool = scope ? inCollection.filter((product) => scope.test(productSearchText(product))) : inCollection
    return detailAxis.groups
      .map((group) => ({ ...group, count: pool.filter((product) => groupMatches(group, productSearchText(product))).length }))
      .filter((group) => group.count > 0)
  }, [detailAxis, inCollection])

  const detailFilter = details.find((group) => group.label === detail)
  const detailScope = detailAxis?.scope

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    const list = inCollection.filter((product) => {
      const searchable = productSearchText(product)
      const matchesStyle = !styleFilter || groupMatches(styleFilter, searchable)
      const matchesDetail = !detailFilter
        || ((!detailScope || detailScope.test(searchable)) && groupMatches(detailFilter, searchable))
      const matchesTerm = !term
        || product.name.toLowerCase().includes(term)
        || product.category.toLowerCase().includes(term)
        || (product.description ?? '').toLowerCase().includes(term)
      return matchesStyle && matchesDetail && matchesTerm
    })
    return [...list].sort((a, b) => {
      if (sort === 'price-asc') return (a.variants[0]?.price ?? 0) - (b.variants[0]?.price ?? 0)
      if (sort === 'price-desc') return (b.variants[0]?.price ?? 0) - (a.variants[0]?.price ?? 0)
      if (sort === 'name') return a.name.localeCompare(b.name)
      return 0
    })
  }, [detailFilter, detailScope, inCollection, query, sort, styleFilter])

  const collectionImage = collectionImages[category]
    ?? filtered.find((product) => product.imageUrl)?.imageUrl
    ?? fakeCategories?.find((item) => item.name.toLowerCase() === "men's clothing")?.image
  const galleryImages = collectionGallery[category] ?? []

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key === 'category') {
      next.delete('style')
      next.delete('detail')
    }
    setParams(next, { replace: true })
  }

  const heading = style || detail || category || (query ? `Results for “${query}”` : isNewArrivals ? 'New arrivals' : 'All products')

  return <section className="store-section store-catalog">
    <div className="store-catalog-hero">
      <div className="store-catalog-head">
        <p className="store-kicker">{style || detail ? category : isNewArrivals ? 'Just landed' : 'Shop'}</p>
        <h1>{heading}</h1>
        <p className="store-muted">
          {isNewArrivals ? 'The newest pieces to reach the studio, freshest first. ' : ''}
          {isLoading ? 'Loading…' : `${filtered.length} ${filtered.length === 1 ? 'product' : 'products'}`}
        </p>
      </div>
      <div className={`store-catalog-visual ${isCollection ? 'is-collection' : ''}`}>
        <img src={isCollection && collectionImage ? collectionImage : isNewArrivals ? '/images/editorial/new-arrivals.jpg' : '/images/editorial/shop.jpg'} alt={isCollection ? `${category} collection inspiration from Fake Store` : ''} />
        {isCollection && <span className="store-collection-stamp">THE EVERYDAY<br />EDIT</span>}
      </div>
    </div>

    {isCollection && galleryImages.length > 0 && <div className="store-collection-gallery" aria-label={`${category} collection images`}>
      {galleryImages.map((image, index) => <div className="store-collection-gallery-item" key={image}>
        <img src={image} alt={`${category} collection look ${index + 1}`} loading="lazy" />
      </div>)}
    </div>}

    <div className="store-filters">
      <div className="store-filter-groups">
        <div className="store-chips">
          <button className={!category ? 'active' : ''} onClick={() => update('category', '')}>All</button>
          {Object.keys(collectionTerms).map((name) => <button key={name} className={category === name ? 'active' : ''} onClick={() => update('category', name)}>{name}</button>)}
          {categories.filter((name) => !collectionTerms[name]).map((name) => <button key={name} className={category === name ? 'active' : ''} onClick={() => update('category', name)}>{name}</button>)}
        </div>
        {styles.length > 1 && <div className="store-chips store-style-chips" aria-label={`${category} types`}>
          <button className={!style ? 'active' : ''} onClick={() => update('style', '')}>All {category.toLowerCase()}</button>
          {styles.map((group) => <button key={group.label} className={style === group.label ? 'active' : ''} onClick={() => update('style', group.label)}>
            {group.label} <small>{group.count}</small>
          </button>)}
        </div>}
        {details.length > 0 && <div className="store-chips store-style-chips" aria-label={`${category} details`}>
          <button className={!detail ? 'active' : ''} onClick={() => update('detail', '')}>{detailAxis?.allLabel ?? 'All'}</button>
          {details.map((group) => <button key={group.label} className={detail === group.label ? 'active' : ''} onClick={() => update('detail', group.label)}>
            {group.label} <small>{group.count}</small>
          </button>)}
        </div>}
      </div>
      <label className="store-sort">
        <span>Sort</span>
        <select value={sort} onChange={(event) => update('sort', event.target.value)}>
          {sortOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
    </div>

    {isError && <p className="store-muted">We could not load the collection. Please refresh and try again.</p>}
    {!isError && !isLoading && filtered.length === 0 && <p className="store-muted">No products match your filters yet.</p>}
    {filtered.length > 0 && <div className="store-grid">{filtered.map((product) => <ProductCard key={product.id} product={product} />)}</div>}
  </section>
}
