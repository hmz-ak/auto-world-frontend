import { Card, Col, Row, Statistic } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import PageHeader from '../../../shared/components/PageHeader';
import { formatCurrency } from '../../../shared/utils/formatters';
import { getDashboardSummary, getMonthlySeries } from '../../reports/services/reportsService';

export default function DashboardPage() {
  const summaryQuery = useQuery({ queryKey: ['dashboard-summary'], queryFn: getDashboardSummary });
  const seriesQuery = useQuery({ queryKey: ['monthly-series'], queryFn: () => getMonthlySeries() });
  const summary = summaryQuery.data;

  return (
    <>
      <PageHeader title="Dashboard" />
      <Row gutter={[16, 16]} className="summary-grid">
        <Col xs={24} md={12} xl={6}>
          <Card><Statistic title="Revenue This Month" value={formatCurrency(summary?.revenueThisMonth)} /></Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card><Statistic title="Expenses This Month" value={formatCurrency(summary?.expensesThisMonth)} /></Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card><Statistic title="Net Profit This Month" value={formatCurrency(summary?.netProfitThisMonth)} /></Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card><Statistic title="Pending Orders" value={summary?.pendingOrders ?? 0} /></Card>
        </Col>
        <Col xs={24} md={8}>
          <Card><Statistic title="Active Workers" value={summary?.activeWorkers ?? 0} /></Card>
        </Col>
        <Col xs={24} md={8}>
          <Card><Statistic title="Salary Due This Saturday" value={formatCurrency(summary?.totalSalaryDueThisSaturday)} /></Card>
        </Col>
        <Col xs={24} md={8}>
          <Card>
            <Statistic
              title="Low / Out of Stock Items"
              value={`${summary?.inventoryItemsLowStock ?? 0} / ${summary?.inventoryItemsOutOfStock ?? 0}`}
              valueStyle={{ color: (summary?.inventoryItemsLowStock ?? 0) > 0 ? '#cf1322' : undefined }}
            />
          </Card>
        </Col>
      </Row>
      <Card title="Revenue vs Expenses">
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={seriesQuery.data ?? []}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="revenue" fill="#52c41a" />
            <Bar dataKey="expenses" fill="#ff4d4f" />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </>
  );
}
