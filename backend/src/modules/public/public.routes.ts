import { Router } from 'express'
import { prisma } from '../../config/database.js'
import { requireAuth } from '../../middlewares/auth.middleware.js'
import { validateBody } from '../../middlewares/validate.middleware.js'
import { FLAT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD, placeOrder } from './order.service.js'
import { contactSchema, orderPaymentSchema, orderSchema } from './public.validation.js'
import {
  paymentMode,
  SUPPORTED_METHODS,
  initializeChapaPayment,
  verifyChapaPayment,
} from './chapa.service.js'

export const publicRoutes = Router()

type OrderRecord = {
  id: string
  reference: string
  status: string
  paymentMethod: string
  paymentStatus: string
  subtotal: unknown
  shippingFee: unknown
  total: unknown
  customerName: string
  phoneNumber: string
  address: string
  city: string
  note: string | null
  paidAt: Date | null
  createdAt: Date
  items: Array<{
    id: string
    productName: string
    sku: string
    size: string | null
    color: string | null
    unitPrice: unknown
    quantity: number
    lineTotal: unknown
  }>
}

const serializeOrder = (order: OrderRecord, paid = order.paymentStatus === 'PAID') => ({
  id: order.id,
  reference: order.reference,
  status: order.status,
  paymentMethod: order.paymentMethod,
  paymentStatus: order.paymentStatus,
  paid,
  subtotal: Number(order.subtotal),
  shippingFee: Number(order.shippingFee),
  total: Number(order.total),
  customerName: order.customerName,
  phoneNumber: order.phoneNumber,
  address: order.address,
  city: order.city,
  note: order.note,
  paidAt: order.paidAt?.toISOString() ?? null,
  createdAt: order.createdAt.toISOString(),
  items: order.items.map((item) => ({
    id: item.id,
    productName: item.productName,
    sku: item.sku,
    size: item.size,
    color: item.color,
    unitPrice: Number(item.unitPrice),
    quantity: item.quantity,
    lineTotal: Number(item.lineTotal),
  })),
})

const markOrderPaid = async (orderId: string) => {
  const existing = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } })
  if (!existing || existing.paymentStatus === 'PAID') return existing
  return prisma.order.update({
    where: { id: orderId },
    data: { status: 'CONFIRMED', paymentStatus: 'PAID', paidAt: new Date() },
    include: { items: true },
  })
}

publicRoutes.get('/catalog', async (_req, res) => {
  const [categories, products] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: 'asc' } }),
    prisma.product.findMany({
      where: { isActive: true },
      include: { category: true, variants: { where: { quantity: { gt: 0 } }, orderBy: { sellingPrice: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    }),
  ])
  res.json({
    data: {
      categories,
      products: products.map((product) => ({
        id: product.id,
        name: product.name,
        description: product.description,
        type: product.type,
        category: product.category.name,
        imageUrl: product.imageUrl,
        variants: product.variants.map((variant) => ({
          id: variant.id,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          price: Number(variant.sellingPrice),
          quantity: variant.quantity,
        })),
      })),
    },
  })
})

publicRoutes.get('/news', async (_req, res) => {
  const data = await prisma.newsArticle.findMany({
    where: { isPublished: true },
    orderBy: { publishedAt: 'desc' },
  })
  res.json({ data })
})

publicRoutes.get('/gallery', async (_req, res) => {
  const data = await prisma.galleryItem.findMany({
    where: { isVisible: true },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
  })
  res.json({ data })
})

publicRoutes.get('/shipping', (_req, res) => {
  res.json({ data: { freeShippingThreshold: FREE_SHIPPING_THRESHOLD, flatShippingFee: FLAT_SHIPPING_FEE } })
})

publicRoutes.get('/payments/config', (_req, res) => {
  res.json({
    data: {
      provider: 'chapa',
      mode: paymentMode,
      currency: 'ETB',
      methods: SUPPORTED_METHODS,
    },
  })
})

publicRoutes.post('/orders', requireAuth, validateBody(orderSchema), async (req, res) => {
  const data = await placeOrder(req.user!, req.body)
  res.status(201).json({ data })
})

publicRoutes.get('/orders', requireAuth, async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: req.user!.id },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  })
  res.json({ data: orders.map((order) => serializeOrder(order)) })
})

/** Start a Chapa hosted checkout for an unpaid order. */
publicRoutes.post('/orders/:reference/payment', requireAuth, validateBody(orderPaymentSchema), async (req, res) => {
  const reference = String(req.params.reference ?? '')
  const order = await prisma.order.findFirst({
    where: { reference, userId: req.user!.id },
    include: { items: true },
  })
  if (!order) {
    res.status(404).json({ error: 'Order not found' })
    return
  }
  if (order.paymentStatus === 'PAID') {
    res.status(400).json({ error: 'This order has already been paid.' })
    return
  }
  if (order.status === 'CANCELLED') {
    res.status(400).json({ error: 'This order was cancelled and can no longer be paid.' })
    return
  }

  const [firstName, ...rest] = order.customerName.split(' ')
  try {
    const session = await initializeChapaPayment({
      orderReference: order.reference,
      amount: Number(order.total),
      email: req.user!.email ?? `${order.reference.toLowerCase()}@boutique.local`,
      firstName,
      lastName: rest.join(' '),
      phoneNumber: order.phoneNumber,
    })
    await prisma.order.update({
      where: { id: order.id },
      data: { paymentReference: session.txRef, paymentMethod: req.body.method },
    })
    res.status(201).json({ data: session })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'The payment could not be started.'
    res.status(502).json({ error: message })
  }
})

/** Confirm the final state of a payment with Chapa, then settle the order. */
publicRoutes.get('/orders/:reference/verify', requireAuth, async (req, res) => {
  const reference = String(req.params.reference ?? '')
  const order = await prisma.order.findFirst({
    where: { reference, userId: req.user!.id },
    include: { items: true },
  })
  if (!order) {
    res.status(404).json({ error: 'Order not found' })
    return
  }
  if (order.paymentStatus === 'PAID') {
    res.json({ data: serializeOrder(order, true) })
    return
  }
  if (!order.paymentReference) {
    res.status(400).json({ error: 'No payment has been started for this order yet.' })
    return
  }

  const result = await verifyChapaPayment(order.paymentReference)
  if (!result.paid) {
    res.json({ data: serializeOrder(order, false) })
    return
  }
  const settled = await markOrderPaid(order.id)
  const fresh = settled ?? order
  res.json({ data: serializeOrder({ ...fresh, paymentStatus: 'PAID', status: 'CONFIRMED' }, true) })
})

/** Chapa calls this after a payment settles; the transaction is always re-verified. */
publicRoutes.post('/payments/chapa/webhook', async (req, res) => {
  const txRef = String((req.body as { tx_ref?: string; trx_ref?: string })?.tx_ref
    ?? (req.body as { trx_ref?: string })?.trx_ref
    ?? '').trim()
  if (!txRef) {
    res.status(200).json({ received: true })
    return
  }
  const order = await prisma.order.findFirst({ where: { paymentReference: txRef } })
  if (order && order.paymentStatus !== 'PAID') {
    const result = await verifyChapaPayment(txRef)
    if (result.paid) await markOrderPaid(order.id)
  }
  res.status(200).json({ received: true })
})

publicRoutes.post('/contact', validateBody(contactSchema), async (req, res) => {
  const submission = await prisma.contactSubmission.create({ data: req.body })
  res.status(201).json({
    data: { id: submission.id, message: 'Your message has been received.' },
  })
})
