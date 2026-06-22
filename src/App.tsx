import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AppLayout from './components/Layout/AppLayout';
import AuditPage from './pages/Audit/AuditPage';
import DashboardPage from './pages/Dashboard/DashboardPage';
import ExpensesPage from './pages/Expenses/ExpensesPage';
import InventoryPage from './pages/Inventory/InventoryPage';
import PurchaseOrdersPage from './pages/PurchaseOrders/PurchaseOrdersPage';
import ReceiptsPage from './pages/Receipts/ReceiptsPage';
import ReportsPage from './pages/Reports/ReportsPage';
import RevenuePage from './pages/Revenue/RevenuePage';
import WorkersPage from './pages/Workers/WorkersPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="workers" element={<WorkersPage />} />
          <Route path="purchase-orders" element={<PurchaseOrdersPage />} />
          <Route path="receipts" element={<ReceiptsPage />} />
          <Route path="audit" element={<AuditPage />} />
          <Route path="revenue" element={<RevenuePage />} />
          <Route path="expenses" element={<ExpensesPage />} />
          <Route path="reports" element={<ReportsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
