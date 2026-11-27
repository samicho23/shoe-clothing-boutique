import { Router } from 'express'
import { prisma } from '../../config/database.js'
import { requireAuth } from '../../middlewares/auth.middleware.js'
import { requireRoles } from '../../middlewares/role.middleware.js'
import { validateBody } from '../../middlewares/validate.middleware.js'
import { BadRequestError } from '../../errors/BadRequestError.js'
import { NotFoundError } from '../../errors/NotFoundError.js'
import { generateReference } from '../../utils/generate-reference.js'
import { writeAuditLog } from '../../utils/audit-log.js'
import { listResource } from '../resource-store.js'
import { purchaseSchema } from './purchase.validation.js'

type PurchaseInput = {
  supplierId: string
  items: Array<{ variantId: string; quantity: number; unitCost: number }>
}

const roundMoney = (value: number) => Math.round(value * 100) / 100

export const purchaseRoutes = Router()
purchaseRoutes.use(requireAuth, requireRoles('ADMIN', 'MANAGER', 'INVENTORY_STAFF'))

purchaseRoutes.get('/', async (req, res) => {
  const data = await listResource('purchases', String(req.query.search ?? ''))
  res.json({ data, total: data.length })
})

purchaseRoutes.post('/', validateBody(purchaseSchema), async (req, res) => {
  const input = req.body as PurchaseInput
  const supplier = await prisma.supplier.findUnique({ where: { id: input.supplierId } })
  if (!supplier) throw new NotFoundError('Supplier not found', 'SUPPLIER_NOT_FOUND')

  const variantIds = [...new Set(input.items.map((item) => item.variantId))]
  const variants = await prisma.productVariant.findMany({ where: { id: { in: variantIds } } })
  if (variants.length !== variantIds.length) {
    throw new NotFoundError('One or more products are no longer available', 'PURCHASE_ITEM_UNAVAILABLE')
  }
  const byId = new Map(variants.map((variant) => [variant.id, variant]))
  const lines = input.items.map((item) => {
    const variant = byId.get(item.variantId)!
    return { productId: variant.productId, variantId: variant.id, quantity: item.quantity, unitCost: item.unitCost }
  })
  const totalAmount = roundMoney(lines.reduce((total, line) => total + line.quantity * line.unitCost, 0))
  const reference = generateReference('PO')

  const purchase = await prisma.purchase.create({
    data: {
      reference,
      supplierId: supplier.id,
      status: 'ORDERED',
      totalAmount,
      items: { create: lines },
    },
  })

  await writeAuditLog(req, 'CREATE', 'Purchase', purchase.id, { reference, totalAmount })

  res.status(201).json({
    data: {
      id: purchase.id,
      createdAt: purchase.createdAt.toISOString(),
      reference,
      supplier: supplier.name,
      items: lines.length,
      total: totalAmount,
      status: purchase.status,
    },
  })
})

purchaseRoutes.patch('/:id/receive', async (req, res) => {
  const id = String(req.params.id)
  const purchase = await prisma.purchase.findUnique({
    where: { id },
    include: { supplier: true, items: true },
  })
  if (!purchase) throw new NotFoundError('Purchase not found', 'PURCHASE_NOT_FOUND')
  if (purchase.status === 'RECEIVED') throw new BadRequestError('This purchase has already been received', 'PURCHASE_ALREADY_RECEIVED')
  if (purchase.status === 'CANCELLED') throw new BadRequestError('Cancelled purchases cannot be received', 'PURCHASE_CANCELLED')

  await prisma.$transaction(async (tx) => {
    for (const item of purchase.items) {
      await tx.productVariant.update({
        where: { id: item.variantId },
        data: { quantity: { increment: item.quantity } },
      })
      await tx.inventoryMovement.create({
        data: {
          variantId: item.variantId,
          userId: req.user!.id,
          type: 'PURCHASE',
          quantity: item.quantity,
          reason: `Supplier delivery ${purchase.reference}`,
        },
      })
      await tx.purchaseItem.update({ where: { id: item.id }, data: { receivedAt: new Date() } })
    }
    await tx.purchase.update({ where: { id }, data: { status: 'RECEIVED' } })
  })

  await writeAuditLog(req, 'UPDATE', 'Purchase', id, { action: 'receive', reference: purchase.reference })

  res.json({
    data: {
      id,
      createdAt: purchase.createdAt.toISOString(),
      reference: purchase.reference,
      supplier: purchase.supplier.name,
      items: purchase.items.length,
      total: Number(purchase.totalAmount),
      status: 'RECEIVED',
    },
  })
})
