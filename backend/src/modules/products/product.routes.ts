import { Router } from 'express'
import { requireAuth } from '../../middlewares/auth.middleware.js'
import { requireRoles } from '../../middlewares/role.middleware.js'
import { validateBody } from '../../middlewares/validate.middleware.js'
import { archiveProductController, createProductController, listProductsController, updateProductController } from './product.controller.js'
import { productSchema, productUpdateSchema } from './product.validation.js'

export const productRoutes = Router()
productRoutes.get('/', listProductsController)
productRoutes.post('/', requireAuth, requireRoles('ADMIN', 'MANAGER', 'INVENTORY_STAFF'), validateBody(productSchema), createProductController)
productRoutes.patch('/:id', requireAuth, requireRoles('ADMIN', 'MANAGER', 'INVENTORY_STAFF'), validateBody(productUpdateSchema), updateProductController)
productRoutes.delete('/:id', requireAuth, requireRoles('ADMIN', 'MANAGER', 'INVENTORY_STAFF'), archiveProductController)
