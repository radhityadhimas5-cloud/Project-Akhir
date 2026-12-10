import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Loading from '../components/Loading';

export default function ProtectedRoute({
  children,
  adminOnly = false,
  userOnly = false,
  staffOrAdminOnly = false,
  allowedRoles = null,
}) {
  const { isAuthenticated, user, isAdmin, isRegularUser, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loading message="Memverifikasi sesi pengguna..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If specific allowed roles are required
  if (allowedRoles && Array.isArray(allowedRoles)) {
    const userRoleLower = (user?.role || '').trim().toLowerCase();
    const allowedLower = allowedRoles.map((r) => r.trim().toLowerCase());
    if (!allowedLower.includes(userRoleLower)) {
      if (isRegularUser) {
        return <Navigate to="/user/dashboard" replace />;
      }
      return <Navigate to="/dashboard" replace />;
    }
  }

  // If a regular user tries to access staff, bendahara, or admin routes
  if ((staffOrAdminOnly || adminOnly) && isRegularUser) {
    return <Navigate to="/user/dashboard" replace />;
  }

  // If a non-admin tries to access admin-only routes
  if (adminOnly && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  // If admin/staff/bendahara tries to access user portal routes
  if (userOnly && !isRegularUser) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

