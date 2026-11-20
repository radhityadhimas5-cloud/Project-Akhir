import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Home from '../pages/Home';
import Login from '../pages/Login';
import DashboardLayout from '../layouts/DashboardLayout';
import Dashboard from '../pages/Dashboard';
import WasteManagement from '../pages/WasteManagement';
import Categories from '../pages/Categories';
import Customers from '../pages/Customers';
import CustomerDetails from '../pages/CustomerDetails';
import Transactions from '../pages/Transactions';
import Reports from '../pages/Reports';
import UserManagement from '../pages/UserManagement';
import Settings from '../pages/Settings';
import DepositRequests from '../pages/DepositRequests';
import WarehouseStock from '../pages/WarehouseStock';
import PengepulManagement from '../pages/PengepulManagement';
import WasteSales from '../pages/WasteSales';
import OperationalExpenses from '../pages/OperationalExpenses';
import ProfitSharingAndWithdrawals from '../pages/ProfitSharingAndWithdrawals';
import ProtectedRoute from './ProtectedRoute';
import { useAuth } from '../contexts/AuthContext';

// Dedicated User Portal imports
import UserLayout from '../layouts/UserLayout';
import UserDashboard from '../pages/user/UserDashboard';
import UserWasteCatalog from '../pages/user/UserWasteCatalog';
import UserTransactions from '../pages/user/UserTransactions';
import UserRewards from '../pages/user/UserRewards';
import UserNotifications from '../pages/user/UserNotifications';
import UserProfile from '../pages/user/UserProfile';

export default function AppRoutes() {
  const { isAuthenticated, isRegularUser } = useAuth();

  return (
    <Routes>
      {/* Public Landing Homepage (Beranda) */}
      <Route path="/" element={<Home />} />

      {/* Public Login Route - Redirects authenticated users according to their role */}
      <Route
        path="/login"
        element={
          isAuthenticated ? (
            isRegularUser ? (
              <Navigate to="/user/dashboard" replace />
            ) : (
              <Navigate to="/dashboard" replace />
            )
          ) : (
            <Login />
          )
        }
      />

      {/* Protected Dashboard Admin, Staff, & Bendahara Modules */}
      <Route
        element={
          <ProtectedRoute staffOrAdminOnly>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />

        {/* Petugas & Admin: Penyetoran & Timbangan Operasional */}
        <Route
          path="/deposit-requests"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'Staff']}>
              <DepositRequests />
            </ProtectedRoute>
          }
        />

        {/* Stok Gudang: Administrator, Staff, Bendahara */}
        <Route
          path="/warehouse-stock"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'Staff', 'Bendahara']}>
              <WarehouseStock />
            </ProtectedRoute>
          }
        />

        {/* Bendahara & Admin: Penjualan Pengepul & Data Mitra Pengepul */}
        <Route
          path="/waste-sales"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'Bendahara']}>
              <WasteSales />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pengepul"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'Bendahara']}>
              <PengepulManagement />
            </ProtectedRoute>
          }
        />

        {/* Bendahara & Admin: Biaya Operasional & Bagi Hasil (SHU) / Penarikan */}
        <Route
          path="/expenses"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'Bendahara']}>
              <OperationalExpenses />
            </ProtectedRoute>
          }
        />
        <Route
          path="/treasury/profit-and-withdrawals"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'Bendahara']}>
              <ProfitSharingAndWithdrawals />
            </ProtectedRoute>
          }
        />

        {/* Master Data Sampah & Kategori: Staff & Admin */}
        <Route
          path="/waste"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'Staff']}>
              <WasteManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/categories"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'Staff']}>
              <Categories />
            </ProtectedRoute>
          }
        />

        {/* Transaksi & Nasabah: Seluruh Peran Backoffice */}
        <Route path="/customers" element={<Customers />} />
        <Route path="/customers/:id" element={<CustomerDetails />} />
        <Route path="/transactions" element={<Transactions />} />

        {/* Laporan & Laba Rugi: Administrator & Bendahara (Staff tidak memiliki akses) */}
        <Route
          path="/reports"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'Bendahara']}>
              <Reports />
            </ProtectedRoute>
          }
        />

        {/* Administrator Restricted Routes */}
        <Route
          path="/users"
          element={
            <ProtectedRoute adminOnly>
              <UserManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute adminOnly>
              <Settings />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* Protected User (Customer) Portal Modules */}
      <Route
        element={
          <ProtectedRoute userOnly>
            <UserLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/user" element={<Navigate to="/user/dashboard" replace />} />
        <Route path="/user/dashboard" element={<UserDashboard />} />
        <Route path="/user/waste" element={<UserWasteCatalog />} />
        <Route path="/user/history" element={<UserTransactions />} />
        <Route path="/user/rewards" element={<UserRewards />} />
        <Route path="/user/notifications" element={<UserNotifications />} />
        <Route path="/user/profile" element={<UserProfile />} />
      </Route>

      {/* Catch-all Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
