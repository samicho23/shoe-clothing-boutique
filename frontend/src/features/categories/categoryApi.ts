import axios from 'axios'

const fakeStoreApi = axios.create({ baseURL: 'https://fakestoreapi.com' })

export type FakeStoreCategory = {
  name: string
  productCount: number
  image?: string
}

type FakeStoreProduct = { image: string }

export const getCategories = async (): Promise<FakeStoreCategory[]> => {
  const { data: names } = await fakeStoreApi.get<string[]>('/products/categories')

  return Promise.all(names.map(async (name) => {
    const { data: products } = await fakeStoreApi.get<FakeStoreProduct[]>(`/products/category/${encodeURIComponent(name)}`)
    return { name, productCount: products.length, image: products[0]?.image }
  }))
}
