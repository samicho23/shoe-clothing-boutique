import { api } from '../../services/api'
import { getPublicCatalog } from '../public/publicApi'

export type PaymentMethod = 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'MOBILE_MONEY'

export type SaleLineInput = { variantId: string; quantity: number }

export type CompleteSaleInput = {
  items: SaleLineInput[]
  paymentMethod: PaymentMethod
  discount: number
  customerName?: string
  customerPhone?: string
}

export type CompletedSale = {
  id: string
  reference: string
  createdAt: string
  cashier: string
  customer: string
  subtotal: number
  discount: number
  total: number
  paymentMethod: PaymentMethod
  items: Array<{
    variantId: string
    productName: string
    sku: string
    size?: string | null
    color?: string | null
    unitPrice: number
    quantity: number
    lineTotal: number
  }>
}

export const getPosCatalog = async () => (await getPublicCatalog()).products

export const completeSale = async (input: CompleteSaleInput) => (
  await api.post<{ data: CompletedSale }>('/sales', input)
).data.data

export const getSales = async () => (await api.get('/sales')).data
