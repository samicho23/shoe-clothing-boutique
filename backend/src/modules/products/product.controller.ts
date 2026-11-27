import type { Request, Response } from 'express'
import { archiveProduct, createProduct, listProducts, updateProduct } from './product.service.js'

export const listProductsController = async (req: Request, res: Response) => {
  const data = await listProducts(String(req.query.search ?? ''), String(req.query.category ?? ''))
  res.json({ data, total: data.length })
}

export const createProductController = async (req: Request, res: Response) => {
  const product = await createProduct(req.body)
  if (!product) {
    res.status(409).json({ error: 'A product with this SKU already exists' })
    return
  }
  res.status(201).json({ data: product })
}

export const updateProductController = async (req: Request, res: Response) => {
  const product = await updateProduct(String(req.params.id), req.body, req.user!.id)
  if (!product) {
    res.status(404).json({ error: 'Product not found' })
    return
  }
  res.json({ data: product })
}

export const archiveProductController = async (req: Request, res: Response) => {
  const archived = await archiveProduct(String(req.params.id))
  if (!archived) {
    res.status(404).json({ error: 'Product not found' })
    return
  }
  res.status(204).send()
}
