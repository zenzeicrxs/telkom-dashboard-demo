import React, { useEffect } from 'react';
import { createBrowserRouter, Navigate, Outlet, useNavigate } from 'react-router';
import { useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { LegalDashboard } from './pages/LegalDashboard';
import { SimulationListPage } from './pages/SimulationListPage';
import { SimulationDetailPage } from './pages/SimulationDetailPage';
import { ProductsPage } from './pages/ProductsPage';
import { FinalsPage } from './pages/FinalsPage';
import { AdminPage } from './pages/AdminPage';
import { ExecutiveReportPage } from './pages/ExecutiveReportPage';

const SalesDashboard = React.lazy(async () => ({
  default: (await import('./pages/SalesDashboard')).SalesDashboard,
}));

function SalesDashboardRoute() {
  return (
    <React.Suspense fallback={
      <div role="status" className="space-y-5 p-4 sm:p-6">
        <p className="text-sm text-slate-600">Memuat dashboard…</p>
        <div aria-hidden="true" className="space-y-5 motion-safe:animate-pulse">
          <div className="h-24 rounded-xl bg-slate-200" />
          <div className="h-52 rounded-xl bg-white" />
        </div>
      </div>
    }>
      <SalesDashboard />
    </React.Suspense>
  );
}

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
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  return <Navigate to={user.role === 'legal' ? '/legal' : '/dashboard'} replace />;
};

// Public route (login page)
const PublicPage: React.FC = () => {
  const user = getStoredUser();
  if (user) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    return <Navigate to={user.role === 'legal' ? '/legal' : '/dashboard'} replace />;
  }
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

// UX: entry to new-simulation goes straight to the detail page without an extra modal step.
// Draft count is still hidden until pagu anggaran is saved, so no phantom total appears.
const NewSimulationPage: React.FC = () => {
  const { createSimulation } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    const run = async () => {
      const sim = await createSimulation();
      navigate(`/new-simulation/${sim.id}`, { replace: true });
    };
    void run();
  }, [createSimulation, navigate]);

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
          { path: 'dashboard', Component: SalesDashboardRoute },
          { path: 'legal', Component: LegalDashboard },
          { path: 'legal/queue', Component: SimulationListPage },
          { path: 'legal/history', Component: SimulationListPage },
          { path: 'admin', Component: AdminPage },
          { path: 'simulations', Component: SimulationListPage },
          { path: 'simulations/:id', Component: SimulationDetailPage },
          { path: 'new-simulation', Component: NewSimulationPage },
          { path: 'new-simulation/:id', Component: SimulationDetailPage },
          { path: 'products', Component: ProductsPage },
          { path: 'finals', Component: FinalsPage },
          { path: 'reports', Component: ExecutiveReportPage },
        ],
      },
    ],
  },
]);
