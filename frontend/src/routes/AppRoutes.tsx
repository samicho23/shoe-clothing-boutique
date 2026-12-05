import { Navigate, Route, Routes } from 'react-router-dom'
import App from '../App'
import { LoginPage } from '../pages/auth/LoginPage'
import { RegisterPage } from '../pages/auth/RegisterPage'
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage'
import { VerifyEmailPage } from '../pages/auth/VerifyEmailPage'
import { UnauthorizedPage } from '../pages/errors/UnauthorizedPage'
import { NotFoundPage } from '../pages/errors/NotFoundPage'
import { ProtectedRoute } from './ProtectedRoute'
import { DashboardPage } from '../pages/dashboard/DashboardPage'
import { PosPage } from '../pages/pos/PosPage'
import { ProductsPage } from '../pages/products/ProductsPage'
import { CategoriesPage } from '../pages/categories/CategoriesPage'
import { CustomersPage } from '../pages/customers/CustomersPage'
import { InventoryPage } from '../pages/inventory/InventoryPage'
import { PaymentsPage } from '../pages/payments/PaymentsPage'
import { PurchasesPage } from '../pages/purchases/PurchasesPage'
import { ReportsPage } from '../pages/reports/ReportsPage'
import { SalesPage } from '../pages/sales/SalesPage'
import { OrdersPage } from '../pages/orders/OrdersPage'
import { SuppliersPage } from '../pages/suppliers/SuppliersPage'
import { UsersPage } from '../pages/users/UsersPage'
import { ProfilePage } from '../pages/profile/ProfilePage'
import { SettingsPage } from '../pages/settings/SettingsPage'
import { AdminPage } from '../pages/admin/AdminPage'
import { RoleBasedRoute } from './RoleBasedRoute'
import { ShopLayout } from '../pages/shop/ShopLayout'
import { HomePage } from '../pages/shop/HomePage'
import { CatalogPage } from '../pages/shop/CatalogPage'
import { ProductPage } from '../pages/shop/ProductPage'
import { CartPage } from '../pages/shop/CartPage'
import { CheckoutPage } from '../pages/shop/CheckoutPage'
import { AccountPage } from '../pages/shop/AccountPage'
import { PaymentReturnPage } from '../pages/shop/PaymentReturnPage'

export function AppRoutes() {
  return <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/reset-password" element={<ResetPasswordPage />} />
    <Route path="/verify-email" element={<VerifyEmailPage />} />
    <Route path="/" element={<ShopLayout />}>
      <Route index element={<HomePage />} />
      <Route path="shop" element={<CatalogPage />} />
      <Route path="shop/:productId" element={<ProductPage />} />
      <Route path="cart" element={<CartPage />} />
      <Route path="checkout" element={<CheckoutPage />} />
      <Route path="checkout/return" element={<PaymentReturnPage />} />
      <Route path="account" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />
    </Route>
    <Route path="/storefront" element={<Navigate to="/" replace />} />
    <Route path="/unauthorized" element={<UnauthorizedPage />} />
    <Route element={<ProtectedRoute><App /></ProtectedRoute>}>
      <Route path="/dashboard" element={<RoleBasedRoute roles={['ADMIN', 'MANAGER', 'CASHIER', 'INVENTORY_STAFF']}><DashboardPage /></RoleBasedRoute>} />
      <Route path="/pos" element={<RoleBasedRoute roles={['ADMIN', 'MANAGER', 'CASHIER']}><PosPage /></RoleBasedRoute>} />
      <Route path="/sales" element={<RoleBasedRoute roles={['ADMIN', 'MANAGER', 'CASHIER']}><SalesPage /></RoleBasedRoute>} />
      <Route path="/orders" element={<RoleBasedRoute roles={['ADMIN', 'MANAGER', 'CASHIER']}><OrdersPage /></RoleBasedRoute>} />
      <Route path="/payments" element={<RoleBasedRoute roles={['ADMIN', 'MANAGER', 'CASHIER']}><PaymentsPage /></RoleBasedRoute>} />
      <Route path="/products" element={<RoleBasedRoute roles={['ADMIN', 'MANAGER', 'INVENTORY_STAFF']}><ProductsPage /></RoleBasedRoute>} />
      <Route path="/categories" element={<RoleBasedRoute roles={['ADMIN', 'MANAGER', 'INVENTORY_STAFF']}><CategoriesPage /></RoleBasedRoute>} />
      <Route path="/inventory" element={<RoleBasedRoute roles={['ADMIN', 'MANAGER', 'INVENTORY_STAFF']}><InventoryPage /></RoleBasedRoute>} />
      <Route path="/purchases" element={<RoleBasedRoute roles={['ADMIN', 'MANAGER', 'INVENTORY_STAFF']}><PurchasesPage /></RoleBasedRoute>} />
      <Route path="/customers" element={<RoleBasedRoute roles={['ADMIN', 'MANAGER', 'CASHIER']}><CustomersPage /></RoleBasedRoute>} />
      <Route path="/suppliers" element={<RoleBasedRoute roles={['ADMIN', 'MANAGER', 'INVENTORY_STAFF']}><SuppliersPage /></RoleBasedRoute>} />
      <Route path="/users" element={<RoleBasedRoute roles={['ADMIN']}><UsersPage /></RoleBasedRoute>} />
      <Route path="/reports" element={<RoleBasedRoute roles={['ADMIN', 'MANAGER']}><ReportsPage /></RoleBasedRoute>} />
      <Route path="/settings" element={<RoleBasedRoute roles={['ADMIN', 'MANAGER']}><SettingsPage /></RoleBasedRoute>} />
      <Route path="/profile" element={<RoleBasedRoute roles={['ADMIN', 'MANAGER', 'CASHIER', 'INVENTORY_STAFF', 'CUSTOMER']}><ProfilePage /></RoleBasedRoute>} />
      <Route path="/admin" element={<RoleBasedRoute roles={['ADMIN']}><AdminPage /></RoleBasedRoute>} />
    </Route>
    <Route path="*" element={<NotFoundPage />} />
  </Routes>
}
