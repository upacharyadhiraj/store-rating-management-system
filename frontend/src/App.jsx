import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/layout/ProtectedRoute';
import LoadingSpinner from './components/common/LoadingSpinner';
import { ROLES, ROLE_HOME_ROUTES } from './utils/constants';

import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';

import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminAddUserPage from './pages/admin/AdminAddUserPage';
import AdminUserDetailsPage from './pages/admin/AdminUserDetailsPage';
import AdminStoresPage from './pages/admin/AdminStoresPage';
import AdminAddStorePage from './pages/admin/AdminAddStorePage';

import UserDashboardPage from './pages/user/UserDashboardPage';
import UserStoresPage from './pages/user/UserStoresPage';

import OwnerDashboardPage from './pages/owner/OwnerDashboardPage';
import OwnerStoresPage from './pages/owner/OwnerStoresPage';
import OwnerRatingsPage from './pages/owner/OwnerRatingsPage';

import ChangePasswordPage from './pages/shared/ChangePasswordPage';
import NotFoundPage from './pages/shared/NotFoundPage';

function RootRedirect() {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <LoadingSpinner fullScreen label="Starting StoreRate..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME_ROUTES[user.role] || '/login'} replace />;
}

function PublicOnlyRoute({ children }) {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <LoadingSpinner fullScreen label="Loading..." />;
  if (isAuthenticated) {
    return <Navigate to={ROLE_HOME_ROUTES[user.role] || '/'} replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />

          {/* Public Routes */}
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />

          {/* System Admin Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={[ROLES.SYSTEM_ADMIN]}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={[ROLES.SYSTEM_ADMIN]}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users/new"
            element={
              <ProtectedRoute allowedRoles={[ROLES.SYSTEM_ADMIN]}>
                <AdminAddUserPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users/:id"
            element={
              <ProtectedRoute allowedRoles={[ROLES.SYSTEM_ADMIN]}>
                <AdminUserDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/stores"
            element={
              <ProtectedRoute allowedRoles={[ROLES.SYSTEM_ADMIN]}>
                <AdminStoresPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/stores/new"
            element={
              <ProtectedRoute allowedRoles={[ROLES.SYSTEM_ADMIN]}>
                <AdminAddStorePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/change-password"
            element={
              <ProtectedRoute allowedRoles={[ROLES.SYSTEM_ADMIN]}>
                <ChangePasswordPage />
              </ProtectedRoute>
            }
          />

          {/* Normal User Routes */}
          <Route
            path="/user/dashboard"
            element={
              <ProtectedRoute allowedRoles={[ROLES.NORMAL_USER]}>
                <UserDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user/stores"
            element={
              <ProtectedRoute allowedRoles={[ROLES.NORMAL_USER]}>
                <UserStoresPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user/change-password"
            element={
              <ProtectedRoute allowedRoles={[ROLES.NORMAL_USER]}>
                <ChangePasswordPage />
              </ProtectedRoute>
            }
          />

          {/* Store Owner Routes */}
          <Route
            path="/owner/dashboard"
            element={
              <ProtectedRoute allowedRoles={[ROLES.STORE_OWNER]}>
                <OwnerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner/stores"
            element={
              <ProtectedRoute allowedRoles={[ROLES.STORE_OWNER]}>
                <OwnerStoresPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner/ratings"
            element={
              <ProtectedRoute allowedRoles={[ROLES.STORE_OWNER]}>
                <OwnerRatingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner/change-password"
            element={
              <ProtectedRoute allowedRoles={[ROLES.STORE_OWNER]}>
                <ChangePasswordPage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
