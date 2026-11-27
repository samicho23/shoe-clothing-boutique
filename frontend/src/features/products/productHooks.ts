import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createProduct, deleteProduct, getProducts, updateProduct } from './productApi'

export const useProducts = (search = '') => useQuery({ queryKey: ['products', search], queryFn: () => getProducts({ search }) })

const useCatalogRefresh = () => {
  const client = useQueryClient()
  return () => Promise.all([
    client.invalidateQueries({ queryKey: ['products'] }),
    client.invalidateQueries({ queryKey: ['public-catalog'] }),
    client.invalidateQueries({ queryKey: ['pos-catalog'] }),
  ])
}

export const useCreateProduct = () => {
  const refresh = useCatalogRefresh()
  return useMutation({ mutationFn: createProduct, onSuccess: refresh })
}

export const useUpdateProduct = () => {
  const refresh = useCatalogRefresh()
  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: Parameters<typeof updateProduct>[1] }) => updateProduct(id, values),
    onSuccess: refresh,
  })
}

export const useDeleteProduct = () => {
  const refresh = useCatalogRefresh()
  return useMutation({ mutationFn: deleteProduct, onSuccess: refresh })
}
