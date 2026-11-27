import { z } from 'zod'

export const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  sku: z.string().trim().min(2).max(40).regex(/^[A-Za-z0-9-]+$/),
  category: z.enum(['Shoes', 'Clothing', 'Accessories', 'Other']),
  price: z.number().finite().nonnegative(),
  stock: z.number().int().nonnegative().default(0),
})

export const productUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  category: z.enum(['Shoes', 'Clothing', 'Accessories', 'Other']).optional(),
  price: z.number().finite().nonnegative().optional(),
  stock: z.number().int().nonnegative().optional(),
}).refine((value) => Object.keys(value).length > 0, { message: 'Provide at least one field to update' })
