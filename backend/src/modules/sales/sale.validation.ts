import { z } from 'zod'

export const saleSchema = z.object({
  items: z.array(z.object({
    variantId: z.string().min(1),
    quantity: z.number().int().positive().max(99),
  })).min(1).max(50),
  paymentMethod: z.enum(['CASH', 'CARD', 'BANK_TRANSFER', 'MOBILE_MONEY']).default('CASH'),
  discount: z.number().min(0).max(1_000_000).default(0),
  customerName: z.string().trim().max(120).optional(),
  customerPhone: z.string().trim().max(40).optional(),
}).strict()
