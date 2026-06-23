import { lazy, Suspense } from 'react';
import { Spin } from 'antd';
import { Route, Routes } from 'react-router-dom';
import ErrorBoundary from '../shared/components/ErrorBoundary';
import AppLayout from '../shared/layout/AppLayout';
import ProtectedRoute from './ProtectedRoute';

const LoginPage = lazy(() => import('../features/auth/pages/LoginPage'));
const DashboardPage = lazy(() => import('../features/dashboard/pages/DashboardPage'));
const ClientsPage = lazy(() => import('../features/clients/pages/ClientsPage'));
const InventoryPage = lazy(() => import('../features/inventory/pages/InventoryPage'));
const WorkersPage = lazy(() => import('../features/workers/pages/WorkersPage'));
const PurchaseOrdersPage = lazy(() => import('../features/purchase-orders/pages/PurchaseOrdersPage'));
const ReceiptsPage = lazy(() => import('../features/receipts/pages/ReceiptsPage'));
const AuditPage = lazy(() => import('../features/audit/pages/AuditPage'));
const RevenuePage = lazy(() => import('../features/revenue/pages/RevenuePage'));
const ExpensesPage = lazy(() => import('../features/expenses/pages/ExpensesPage'));
const ReportsPage = lazy(() => import('../features/reports/pages/ReportsPage'));

function RouteFallback() {
  return (
    <div className="center-screen">
      <Spin size="large" />
    </div>
  );
}

export default function AppRouter() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="clients" element={<ClientsPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="workers" element={<WorkersPage />} />
              <Route path="purchase-orders" element={<PurchaseOrdersPage />} />
              <Route path="receipts" element={<ReceiptsPage />} />
              <Route path="audit" element={<AuditPage />} />
              <Route path="manufacturing" element={<AuditPage />} />
              <Route path="revenue" element={<RevenuePage />} />
              <Route path="expenses" element={<ExpensesPage />} />
              <Route path="reports" element={<ReportsPage />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
