import { api } from '../../services/api'

export type PurchaseRecord = {
  id: string
  createdAt: string
  reference: string
  supplier: string
  items: number
  total: number
  status: string
}

export const getPurchases = async () => (await api.get('/purchases')).data

export const receivePurchase = async (id: string) => {
  const response = await api.patch<{ data: PurchaseRecord }>(`/purchases/${id}/receive`)
  return response.data.data
}
