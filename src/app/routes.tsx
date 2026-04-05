import React, { useEffect } from 'react';
import { createBrowserRouter, Navigate, Outlet, useNavigate } from 'react-router';
import { useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { SalesDashboard } from './pages/SalesDashboard';
import { LegalDashboard } from './pages/LegalDashboard';
import { SimulationListPage } from './pages/SimulationListPage';
import { SimulationDetailPage } from './pages/SimulationDetailPage';
import { ProductsPage } from './pages/ProductsPage';
import { FinalsPage } from './pages/FinalsPage';

// ---------------------------------------------------------------------------
// Auth helpers — read from the global store snapshot via localStorage so
// route guards are never blocked by React tree issues.
// ---------------------------------------------------------------------------
const STORAGE_KEY_USER = 'telkom_presales_user';

const getStoredUser = (): { role: string } | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

// Index redirect
const IndexPage: React.FC = () => {
  const user = getStoredUser();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'legal' ? '/legal' : '/dashboard'} replace />;
};

// Public route (login page)
const PublicPage: React.FC = () => {
  const user = getStoredUser();
  if (user) return <Navigate to={user.role === 'legal' ? '/legal' : '/dashboard'} replace />;
  return <LoginPage />;
};

// Protected layout shell + auth guard
const ProtectedLayout: React.FC = () => {
  const user = getStoredUser();
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
};

// New simulation — useApp works here because the store is module-level
const NewSimulationPage: React.FC = () => {
  const { createSimulation } = useApp();
  const navigate = useNavigate();
  useEffect(() => {
    const sim = createSimulation();
    navigate(`/simulations/${sim.id}`, { replace: true });
  }, []);
  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-slate-500 text-sm">Membuat simulasi baru...</div>
    </div>
  );
};

export const router = createBrowserRouter([
  {
    path: '/',
    children: [
      { index: true, Component: IndexPage },
      { path: 'login', Component: PublicPage },
      {
        Component: ProtectedLayout,
        children: [
          { path: 'dashboard', Component: SalesDashboard },
          { path: 'legal', Component: LegalDashboard },
          { path: 'legal/queue', Component: SimulationListPage },
          { path: 'legal/history', Component: SimulationListPage },
          { path: 'simulations', Component: SimulationListPage },
          { path: 'simulations/:id', Component: SimulationDetailPage },
          { path: 'new-simulation', Component: NewSimulationPage },
          { path: 'products', Component: ProductsPage },
          { path: 'finals', Component: FinalsPage },
        ],
      },
    ],
  },
]);