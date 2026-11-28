import React from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { StatusPanel } from '../../components/StatusPanel/StatusPanel';
import { useAuth } from '../../features/auth/AuthContext';
import { ADMIN_ROLES } from './adminShared';
import { AdminDashboard } from './AdminDashboard';
import { AdminOrders } from './AdminOrders';
import { AdminCustomers } from './AdminCustomers';
import { AdminProducts } from './AdminProducts';
import { AdminCategories } from './AdminCategories';
import './Admin.css';
import { useSeo } from '../../hooks/useSeo';

// /admin/*. The role check here only hides the UI; every admin endpoint is
// authorized on the server (ADMIN / SUPER_ADMIN), which is the real boundary.
const SECTIONS = [
  { to: 'dashboard', label: 'Dashboard', element: <AdminDashboard /> },
  { to: 'orders', label: 'Orders', element: <AdminOrders /> },
  { to: 'customers', label: 'Customers', element: <AdminCustomers /> },
  { to: 'products', label: 'Products', element: <AdminProducts /> },
  { to: 'categories', label: 'Categories', element: <AdminCategories /> },
];

export const AdminPortal = () => {
  useSeo({ title: 'Admin', noindex: true });
  const { status, user } = useAuth();

  if (status === 'loading') {
    return <div className="status-page"><StatusPanel>Loading…</StatusPanel></div>;
  }
  if (status !== 'authenticated') {
    return (
      <div className="status-page">
        <StatusPanel title="Sign in to continue" actions={[{ label: 'Sign in', to: '/login', state: { from: '/admin' } }]}>
          The admin portal is for Arhaviora staff.
        </StatusPanel>
      </div>
    );
  }
  if (!ADMIN_ROLES.has(user?.role)) {
    return (
      <div className="status-page">
        <StatusPanel title="Not available" actions={[{ label: 'Back to shop', to: '/shop' }]}>
          This account does not have access to the admin portal.
        </StatusPanel>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <h1 className="admin-title">Admin</h1>
      <nav className="admin-nav" aria-label="Admin sections">
        {SECTIONS.map((s) => (
          // Absolute paths: with v7_relativeSplatPath, relative links inside the
          // /admin/* splat resolve against the full URL and the catch-all loops.
          <NavLink key={s.to} to={`/admin/${s.to}`} className={({ isActive }) => (isActive ? 'active' : undefined)}>
            {s.label}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        {SECTIONS.map((s) => <Route key={s.to} path={s.to} element={s.element} />)}
        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
      </Routes>
    </div>
  );
};

export default AdminPortal;
