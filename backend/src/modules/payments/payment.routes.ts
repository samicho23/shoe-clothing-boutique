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
import { paymentSchema } from './payment.validation.js'

type PaymentInput = {
  saleId: string
  method: 'CASH' | 'BANK_TRANSFER' | 'CARD' | 'MOBILE_MONEY'
  amount: number
}

const roundMoney = (value: number) => Math.round(value * 100) / 100

export const paymentRoutes = Router()
paymentRoutes.use(requireAuth, requireRoles('ADMIN', 'MANAGER', 'CASHIER'))

paymentRoutes.get('/', async (req, res) => {
  const data = await listResource('payments', String(req.query.search ?? ''))
  res.json({ data, total: data.length })
})

paymentRoutes.post('/', validateBody(paymentSchema), async (req, res) => {
  const input = req.body as PaymentInput
  const sale = await prisma.sale.findUnique({
    where: { id: input.saleId },
    include: { payments: true },
  })
  if (!sale) throw new NotFoundError('Sale not found', 'SALE_NOT_FOUND')
  if (sale.status === 'CANCELLED') throw new BadRequestError('Cancelled sales cannot take payments', 'SALE_CANCELLED')

  const paid = roundMoney(sale.payments.reduce((total, payment) => total + Number(payment.amount), 0))
  const outstanding = roundMoney(Number(sale.total) - paid)
  if (outstanding <= 0) throw new BadRequestError('This sale is already fully paid', 'SALE_ALREADY_PAID')
  if (input.amount > outstanding) {
    throw new BadRequestError(`The payment exceeds the outstanding balance of $${outstanding.toFixed(2)}`, 'PAYMENT_EXCEEDS_BALANCE')
  }

  const reference = generateReference('PAY')
  const payment = await prisma.$transaction(async (tx) => {
    const created = await tx.payment.create({
      data: { saleId: sale.id, method: input.method, amount: input.amount, reference },
    })
    const totalPaid = roundMoney(paid + input.amount)
    await tx.sale.update({
      where: { id: sale.id },
      data: { paymentStatus: totalPaid >= Number(sale.total) ? 'PAID' : 'PARTIAL' },
    })
    return created
  })

  await writeAuditLog(req, 'CREATE', 'Payment', payment.id, {
    saleReference: sale.receiptNumber,
    amount: input.amount,
    method: input.method,
  })

  res.status(201).json({
    data: {
      id: payment.id,
      createdAt: payment.createdAt.toISOString(),
      reference,
      saleReference: sale.receiptNumber,
      method: payment.method,
      amount: Number(payment.amount),
      status: 'Completed',
    },
  })
})
