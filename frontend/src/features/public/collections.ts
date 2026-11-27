import type { CatalogProduct } from './publicApi'

export const collectionTerms: Record<string, RegExp> = {
  Shoes: /shoe|sneaker|boot|heel|loafer|sandal|slide|moccasin|footwear/i,
  'T-shirts': /t[ -]?shirts?|tees?|graphic tee/i,
  Shorts: /shorts?|jorts?/i,
  Shirts: /shirts?|blouse|overshirt|shacket|polo/i,
  Trousers: /trousers?|pants|jeans?|chinos?|leggings|cargo/i,
}

export type StyleGroup = { label: string; test: RegExp | ((text: string) => boolean) }

// Groups may use a regex or a predicate, so chips like "solid colour" can exclude patterns.
export const groupMatches = (group: StyleGroup, text: string) =>
  typeof group.test === 'function' ? group.test(text) : group.test.test(text)

export const collectionStyles: Record<string, StyleGroup[]> = {
  Shoes: [
    { label: 'Nike', test: /nike|dunk|air max/i },
    { label: 'Adidas', test: /adidas|samba|gazelle/i },
    { label: 'Jordan', test: /jordan/i },
    { label: 'New Balance', test: /new balance/i },
    { label: 'Vans', test: /vans|old skool/i },
    { label: 'Converse', test: /converse|chuck/i },
    { label: 'Puma', test: /puma|suede classic/i },
    { label: 'Timberland', test: /timberland|work boot/i },
  ],
  'T-shirts': [
    { label: 'Graphic tees', test: /graphic|print/i },
    { label: 'Plain tees', test: /crew|plain|boxy|heavyweight|pima/i },
    { label: 'Raglan', test: /raglan/i },
    { label: 'Long sleeve', test: /long[ -]?sleeve/i },
  ],
  Shorts: [
    { label: 'Linen', test: /linen/i },
    { label: 'Denim & jorts', test: /denim|jeans?|jorts?/i },
    { label: 'Cargo', test: /cargo/i },
    { label: 'Chino', test: /chino/i },
  ],
  Shirts: [
    { label: 'Dress shirts', test: /dress shirt|poplin/i },
    { label: 'Oxford button-down', test: /oxford/i },
    { label: 'Casual button-up', test: /casual|button[ -]?up|gingham|chambray/i },
    { label: 'Linen', test: /linen/i },
    { label: 'Mandarin & band collar', test: /mandarin|band collar|camp collar/i },
    { label: 'Overshirt & shacket', test: /overshirt|shacket/i },
    { label: 'Flannel', test: /flannel/i },
    { label: 'Checkered, plaid & gingham', test: /plaid|check|gingham|tartan/i },
    { label: 'Printed & floral', test: /print|floral|paisley/i },
    { label: 'Denim & chambray', test: /denim|chambray/i },
    { label: 'Olive green', test: /olive|green/i },
    { label: 'Beige, cream & khaki', test: /beige|cream|khaki|sand|tan/i },
    { label: 'Polos', test: /polo|piqué|pique/i },
    { label: 'Solid color', test: (text) => !/print|floral|gingham|plaid|check|stripe|tartan|colourblock|graphic/i.test(text) },
  ],
  Trousers: [
    { label: 'Jeans & denim', test: /jeans?|denim/i },
    { label: 'Dress pants', test: /tailored|dress pant/i },
    { label: 'Pleated', test: /pleat/i },
    { label: 'Chinos', test: /chino/i },
    { label: 'Corduroy', test: /corduroy/i },
    { label: 'Sweatpants', test: /sweatpant|jogger|jersey/i },
    { label: 'Wide-leg & baggy', test: /wide[ -]?leg|baggy|loose/i },
    { label: 'Slim fit', test: /slim/i },
    { label: 'Skinny fit', test: /skinny/i },
  ],
}

export const collectionImages: Record<string, string> = {
  Shoes: '/images/products/nike-dunk-low.jpg',
  'T-shirts': '/images/products/white-graphic-tee.jpg',
  Shorts: '/images/products/denim-shorts.jpg',
  Shirts: '/images/products/plaid-flannel-shirt.jpg',
  Trousers: '/images/products/tailored-trousers.jpg',
}

// A second filter axis. `scope` limits the axis to part of the collection, `allLabel` titles its reset chip.
export type DetailAxis = { allLabel: string; scope?: RegExp; groups: StyleGroup[] }

// A second filter axis, used for the washes and details of denim.
export const denimTest = /jeans?|denim/i

export const collectionDetails: Record<string, DetailAxis> = {
  Trousers: {
    allLabel: 'All washes',
    scope: denimTest,
    groups: [
      { label: 'Black & washed black', test: /black/i },
      { label: 'Dark indigo', test: /indigo|dark wash/i },
      { label: 'Light blue & ice wash', test: /ice wash|light blue|light wash/i },
      { label: 'Carpenter', test: /carpenter/i },
      { label: 'Patchwork', test: /patchwork/i },
      { label: 'Selvedge & raw denim', test: /selvedge|raw denim/i },
      { label: 'Acid & vintage wash', test: /acid|vintage/i },
      { label: 'Ripped & distressed', test: /ripped|distressed/i },
    ],
  },
  Shorts: {
    allLabel: 'All colors',
    groups: [
      { label: 'Brown & tan', test: /brown|tan|camel|khaki|sand|stone/i },
      { label: 'Pastel blue', test: /pastel|sky blue|powder/i },
      { label: 'Mint green', test: /mint/i },
      { label: 'Coral & terracotta', test: /coral|terracotta|rust/i },
      { label: 'Light & mid-blue wash', test: /light wash|mid[ -]?blue|washed blue|blue wash/i },
      { label: 'White & off-white', test: /white/i },
      { label: 'Navy blue', test: /navy/i },
      { label: 'Black', test: /black/i },
      { label: 'Heather grey & charcoal', test: /heather|charcoal|grey|gray/i },
    ],
  },
}

export const collectionGallery: Record<string, string[]> = {
  Shoes: [
    '/images/products/nike-dunk-low.jpg',
    '/images/products/nike-air-max-90.jpg',
    '/images/products/air-jordan-1-mid.jpg',
    '/images/products/adidas-samba-og.jpg',
    '/images/products/adidas-gazelle.jpg',
    '/images/products/new-balance-550.jpg',
    '/images/products/vans-old-skool.jpg',
    '/images/products/converse-chuck-taylor.jpg',
    '/images/products/puma-suede-classic.jpg',
    '/images/products/timberland-6-inch-boot.jpg',
  ],
  'T-shirts': [
    '/images/products/white-graphic-tee.jpg',
    '/images/products/orange-graphic-tee.jpg',
    '/images/products/mauve-crew-tee.jpg',
    '/images/products/dream-graphic-tee.jpg',
    '/images/products/colourblock-raglan-tee.jpg',
    '/images/products/black-boxy-tee.jpg',
    '/images/products/long-sleeve-tee.jpg',
  ],
  Shorts: [
    '/images/products/denim-shorts.jpg',
    '/images/products/light-wash-denim-jorts.jpg',
    '/images/products/sand-linen-shorts.jpg',
    '/images/products/mint-linen-shorts.jpg',
    '/images/products/off-white-linen-shorts.jpg',
    '/images/products/stone-chino-shorts.jpg',
    '/images/products/pastel-blue-chino-shorts.jpg',
    '/images/products/coral-chino-shorts.jpg',
    '/images/products/navy-cargo-shorts.jpg',
    '/images/products/tan-cargo-shorts.jpg',
    '/images/products/black-denim-shorts.jpg',
    '/images/products/charcoal-chino-shorts.jpg',
  ],
  Shirts: [
    '/images/products/white-poplin-dress-shirt.jpg',
    '/images/products/olive-linen-shirt.jpg',
    '/images/products/blue-gingham-shirt.jpg',
    '/images/products/plaid-flannel-shirt.jpg',
    '/images/products/cream-oxford-shirt.jpg',
    '/images/products/mandarin-collar-shirt.jpg',
    '/images/products/green-overshirt.jpg',
    '/images/products/sand-shacket.jpg',
    '/images/products/navy-chambray-shirt.jpg',
  ],
  Trousers: [
    '/images/products/tailored-trousers.jpg',
    '/images/products/slim-straight-jeans.jpg',
    '/images/products/baggy-wide-leg-jeans.jpg',
    '/images/products/skinny-black-jeans.jpg',
    '/images/products/pleated-wool-trousers.jpg',
    '/images/products/stone-chino-trousers.jpg',
    '/images/products/slim-fit-chino.jpg',
    '/images/products/brown-corduroy-trousers.jpg',
    '/images/products/grey-jersey-sweatpants.jpg',
  ],
}

// Descriptions mention neighbouring pieces ("the same rigid denim as our jeans"),
// so collection matching uses the name and type only.
export const productSearchText = (product: CatalogProduct) =>
  `${product.name} ${product.category} ${product.type}`

export const matchesCollection = (product: CatalogProduct, category: string) => {
  if (!category) return true
  const term = collectionTerms[category]
  if (!term) return product.category === category
  const text = productSearchText(product)
  const isTee = /t[ -]?shirts?|tees?|graphic tee/i.test(text)
  const isShorts = /shorts?|jorts?/i.test(text)
  return term.test(text)
    && !(category === 'Shirts' && isTee)
    && !(category === 'Trousers' && isShorts)
}
