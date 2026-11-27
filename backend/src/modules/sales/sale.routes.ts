import { Router } from 'express'
import { prisma } from '../../config/database.js'
import { requireAuth } from '../../middlewares/auth.middleware.js'
import { requireRoles } from '../../middlewares/role.middleware.js'
import { validateBody } from '../../middlewares/validate.middleware.js'
import { BadRequestError } from '../../errors/BadRequestError.js'
import { NotFoundError } from '../../errors/NotFoundError.js'
import { generateReference } from '../../utils/generate-reference.js'
import { writeAuditLog } from '../../utils/audit-log.js'
import { saleSchema } from './sale.validation.js'

type SaleInput = {
  items: Array<{ variantId: string; quantity: number }>
  paymentMethod: 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'MOBILE_MONEY'
  discount: number
  customerName?: string
  customerPhone?: string
}

const roundMoney = (value: number) => Math.round(value * 100) / 100

export const saleRoutes = Router()
saleRoutes.use(requireAuth, requireRoles('ADMIN', 'MANAGER', 'CASHIER'))

saleRoutes.get('/', async (req, res) => {
  const search = String(req.query.search ?? '').trim()
  const rows = await prisma.sale.findMany({
    where: search
      ? {
          OR: [
            { receiptNumber: { contains: search, mode: 'insensitive' } },
            { customer: { name: { contains: search, mode: 'insensitive' } } },
          ],
        }
      : {},
    include: { customer: true, user: true, payments: { take: 1, orderBy: { createdAt: 'desc' } } },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })
  res.json({
    data: rows.map((row) => ({
      id: row.id,
      createdAt: row.createdAt.toISOString(),
      reference: row.receiptNumber,
      customer: row.customer?.name ?? 'Walk-in customer',
      cashier: `${row.user.firstName} ${row.user.lastName}`.trim(),
      method: row.payments[0]?.method ?? '—',
      total: Number(row.total),
      status: row.paymentStatus,
    })),
    total: rows.length,
  })
})

saleRoutes.post('/', validateBody(saleSchema), async (req, res) => {
  const input = req.body as SaleInput
  const cashier = req.user!

  const quantities = new Map<string, number>()
  for (const item of input.items) {
    quantities.set(item.variantId, (quantities.get(item.variantId) ?? 0) + item.quantity)
  }

  const variants = await prisma.productVariant.findMany({
    where: { id: { in: [...quantities.keys()] } },
    include: { product: true },
  })

  if (variants.length !== quantities.size) {
    throw new NotFoundError('One or more items are no longer available', 'SALE_ITEM_UNAVAILABLE')
  }

  const lines = variants.map((variant) => {
    const quantity = quantities.get(variant.id) ?? 0
    if (quantity > variant.quantity) {
      throw new BadRequestError(
        `${variant.product.name}${variant.size ? ` (${variant.size})` : ''} only has ${variant.quantity} left in stock`,
        'INSUFFICIENT_STOCK',
      )
    }
    const unitPrice = Number(variant.sellingPrice)
    return {
      productId: variant.productId,
      variantId: variant.id,
      productName: variant.product.name,
      sku: variant.sku,
      size: variant.size,
      color: variant.color,
      unitPrice,
      quantity,
      lineTotal: roundMoney(unitPrice * quantity),
    }
  })

  const subtotal = roundMoney(lines.reduce((total, line) => total + line.lineTotal, 0))
  const discount = roundMoney(Math.min(input.discount, subtotal))
  const total = roundMoney(subtotal - discount)
  const receiptNumber = generateReference('SAL')
  const customerName = input.customerName?.trim()
  const customerPhone = input.customerPhone?.trim()

  const sale = await prisma.$transaction(async (tx) => {
    let customerId: string | undefined
    if (customerPhone) {
      const existing = await tx.customer.findFirst({ where: { phone: customerPhone } })
      customerId = existing?.id ?? (await tx.customer.create({
        data: { name: customerName || 'Walk-in customer', phone: customerPhone },
      })).id
    } else if (customerName) {
      customerId = (await tx.customer.create({ data: { name: customerName } })).id
    }

    const created = await tx.sale.create({
      data: {
        receiptNumber,
        userId: cashier.id,
        customerId,
        status: 'COMPLETED',
        subtotal,
        discount,
        total,
        paymentStatus: 'PAID',
        items: {
          create: lines.map((line) => ({
            productId: line.productId,
            variantId: line.variantId,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            totalPrice: line.lineTotal,
          })),
        },
        payments: {
          create: {
            method: input.paymentMethod,
            amount: total,
            reference: generateReference('PAY'),
          },
        },
      },
      include: { customer: true },
    })

    for (const line of lines) {
      const updated = await tx.productVariant.updateMany({
        where: { id: line.variantId, quantity: { gte: line.quantity } },
        data: { quantity: { decrement: line.quantity } },
      })
      if (updated.count === 0) {
        throw new BadRequestError(
          `${line.productName} is no longer available in that quantity`,
          'INSUFFICIENT_STOCK',
        )
      }
      await tx.inventoryMovement.create({
        data: {
          variantId: line.variantId,
          userId: cashier.id,
          type: 'SALE',
          quantity: -line.quantity,
          reason: `In-store sale ${receiptNumber}`,
        },
      })
    }

    return created
  })

  await writeAuditLog(req, 'CREATE', 'Sale', sale.id, { receiptNumber, total, paymentMethod: input.paymentMethod })

  res.status(201).json({
    data: {
      id: sale.id,
      reference: sale.receiptNumber,
      createdAt: sale.createdAt.toISOString(),
      cashier: `${cashier.name}`,
      customer: sale.customer?.name ?? 'Walk-in customer',
      subtotal,
      discount,
      total,
      paymentMethod: input.paymentMethod,
      items: lines.map(({ variantId, productName, sku, size, color, unitPrice, quantity, lineTotal }) => ({
        variantId,
        productName,
        sku,
        size,
        color,
        unitPrice,
        quantity,
        lineTotal,
      })),
    },
  })
})
