import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import type { UserRole } from '../types/user'
export function RoleBasedRoute({ roles, children }: { roles: UserRole[]; children: ReactNode }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (roles.includes(user.role)) return <>{children}</>
  return <Navigate to={user.role === 'CUSTOMER' ? '/account' : '/unauthorized'} replace />
}
