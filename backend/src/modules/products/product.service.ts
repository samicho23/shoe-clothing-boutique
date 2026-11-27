import type { Product } from './product.types.js'
import type { z } from 'zod'
import type { productSchema, productUpdateSchema } from './product.validation.js'
import { prisma } from '../../config/database.js'

type ProductInput = z.infer<typeof productSchema>
type ProductUpdateInput = z.infer<typeof productUpdateSchema>
const toProduct = (product: { id: string; name: string; type: string; createdAt: Date; variants: { sku: string; sellingPrice: unknown; quantity: number }[]; category: { name: string } }): Product => {
  const variant = product.variants[0]
  const stock = variant?.quantity ?? 0
  return {
    id: product.id,
    name: product.name,
    sku: variant?.sku ?? '',
    category: product.category.name as Product['category'],
    price: Number(variant?.sellingPrice ?? 0),
    stock,
    status: stock === 0 ? 'Out of stock' : stock < 10 ? 'Low stock' : 'In stock',
    createdAt: product.createdAt.toISOString(),
  }
}

export const listProducts = async (search = '', category = '') => {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      ...(search.trim() ? { OR: [{ name: { contains: search.trim(), mode: 'insensitive' } }, { variants: { some: { sku: { contains: search.trim(), mode: 'insensitive' } } } }] } : {}),
      ...(category ? { category: { name: category } } : {}),
    },
    include: { category: true, variants: { orderBy: { createdAt: 'asc' }, take: 1 } },
    orderBy: { createdAt: 'desc' },
  })
  return products.map(toProduct)
}

export const createProduct = async (input: ProductInput) => {
  const existing = await prisma.productVariant.findUnique({ where: { sku: input.sku } })
  if (existing) return null
  const category = await prisma.category.upsert({
    where: { name: input.category },
    update: {},
    create: { name: input.category, slug: input.category.toLowerCase().replace(/[^a-z0-9]+/g, '-') },
  })
  const product = await prisma.product.create({
    data: {
      name: input.name,
      type: input.category.toUpperCase() as 'SHOES' | 'CLOTHING' | 'ACCESSORIES' | 'OTHER',
      categoryId: category.id,
      variants: { create: { sku: input.sku, sellingPrice: input.price, costPrice: 0, quantity: input.stock } },
    },
    include: { category: true, variants: true },
  })
  return toProduct(product)
}

export const updateProduct = async (id: string, input: ProductUpdateInput, userId: string) => {
  const existing = await prisma.product.findUnique({
    where: { id },
    include: { category: true, variants: { orderBy: { createdAt: 'asc' }, take: 1 } },
  })
  if (!existing) return null
  const variant = existing.variants[0]

  return prisma.$transaction(async (tx) => {
    if (input.category && input.category !== existing.category.name) {
      const category = await tx.category.upsert({
        where: { name: input.category },
        update: {},
        create: { name: input.category, slug: input.category.toLowerCase().replace(/[^a-z0-9]+/g, '-') },
      })
      await tx.product.update({
        where: { id },
        data: {
          categoryId: category.id,
          type: input.category.toUpperCase() as 'SHOES' | 'CLOTHING' | 'ACCESSORIES' | 'OTHER',
        },
      })
    }
    if (input.name) {
      await tx.product.update({ where: { id }, data: { name: input.name } })
    }
    if (variant) {
      if (input.price !== undefined) {
        await tx.productVariant.update({ where: { id: variant.id }, data: { sellingPrice: input.price } })
      }
      if (input.stock !== undefined && input.stock !== variant.quantity) {
        const delta = input.stock - variant.quantity
        await tx.productVariant.update({ where: { id: variant.id }, data: { quantity: input.stock } })
        await tx.inventoryMovement.create({
          data: {
            variantId: variant.id,
            userId,
            type: 'ADJUSTMENT',
            quantity: delta,
            reason: `Catalog edit for ${variant.sku}`,
          },
        })
      }
    }
    const updated = await tx.product.findUniqueOrThrow({
      where: { id },
      include: { category: true, variants: { orderBy: { createdAt: 'asc' }, take: 1 } },
    })
    return toProduct(updated)
  })
}

export const archiveProduct = async (id: string) => {
  const existing = await prisma.product.findUnique({ where: { id }, select: { id: true } })
  if (!existing) return false
  await prisma.product.update({ where: { id }, data: { isActive: false } })
  return true
}
