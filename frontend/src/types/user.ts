export type UserRole = 'ADMIN' | 'MANAGER' | 'CASHIER' | 'INVENTORY_STAFF' | 'CUSTOMER'
export type User = { id: string; name: string; email: string; role: UserRole }

export const getRoleLandingPath = (role: UserRole) => {
  switch (role) {
    case 'ADMIN': return '/admin'
    case 'CASHIER': return '/pos'
    case 'INVENTORY_STAFF': return '/inventory'
    case 'CUSTOMER': return '/'
    case 'MANAGER': return '/dashboard'
  }
}
