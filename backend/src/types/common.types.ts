export type UserRole = 'ADMIN' | 'MANAGER' | 'CASHIER' | 'INVENTORY_STAFF' | 'CUSTOMER'

export type AuthUser = {
  id: string
  email: string
  name: string
  role: UserRole
}
