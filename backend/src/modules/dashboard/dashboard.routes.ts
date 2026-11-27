import { Router } from 'express'
import { requireAuth } from '../../middlewares/auth.middleware.js'
import { requireRoles } from '../../middlewares/role.middleware.js'
import { prisma } from '../../config/database.js'
export const dashboardRoutes = Router()
dashboardRoutes.use(requireAuth, requireRoles('ADMIN', 'MANAGER', 'CASHIER', 'INVENTORY_STAFF'))
dashboardRoutes.get('/', async (_req, res) => {
  const [products, sales, totals] = await Promise.all([
    prisma.productVariant.findMany({ select: { quantity: true, minimumStock: true } }),
    prisma.sale.findMany({
      select: { id: true, receiptNumber: true, total: true, paymentStatus: true, createdAt: true, customer: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.sale.aggregate({ _sum: { total: true }, where: { status: 'COMPLETED' } }),
  ])
  res.json({
    data: {
      productCount: products.length,
      lowStockCount: products.filter((item) => item.quantity <= item.minimumStock).length,
      salesTotal: Number(totals._sum.total ?? 0),
      recentSales: sales.map((sale) => ({
        id: sale.id,
        createdAt: sale.createdAt.toISOString(),
        reference: sale.receiptNumber,
        customer: sale.customer?.name ?? 'Walk-in customer',
        total: Number(sale.total),
        status: sale.paymentStatus,
      })),
    },
  })
})
