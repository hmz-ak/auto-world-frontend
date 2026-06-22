import { Alert, App, Card, Col, Row, Skeleton, Statistic } from 'antd';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import PageHeader from '../../../shared/components/PageHeader';
import { useQueryErrorNotifications } from '../../../shared/hooks/useQueryErrorNotifications';
import { formatCurrency } from '../../../shared/utils/formatters';
import { getDashboardSummary, getMonthlySeries } from '../../reports/services/reportsService';

function StatisticCard({ title, children }: { title: string; children: ReactNode }) {
  return <Card>{children ?? <Statistic title={title} value="-" />}</Card>;
}

export default function DashboardPage() {
  const { notification } = App.useApp();
  const summaryQuery = useQuery({ queryKey: ['dashboard-summary'], queryFn: getDashboardSummary });
  const seriesQuery = useQuery({ queryKey: ['monthly-series'], queryFn: () => getMonthlySeries() });
  const summary = summaryQuery.data;
  useQueryErrorNotifications(notification, [summaryQuery, seriesQuery]);
  const isSummaryLoading = summaryQuery.isLoading;

  return (
    <>
      <PageHeader title="Dashboard" />
      <Row gutter={[16, 16]} className="summary-grid">
        <Col xs={24} md={12} xl={6}>
          <StatisticCard title="Revenue This Month">{isSummaryLoading ? <Skeleton.Input active size="large" /> : <Statistic title="Revenue This Month" value={formatCurrency(summary?.revenueThisMonth)} />}</StatisticCard>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <StatisticCard title="Expenses This Month">{isSummaryLoading ? <Skeleton.Input active size="large" /> : <Statistic title="Expenses This Month" value={formatCurrency(summary?.expensesThisMonth)} />}</StatisticCard>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <StatisticCard title="Net Profit This Month">{isSummaryLoading ? <Skeleton.Input active size="large" /> : <Statistic title="Net Profit This Month" value={formatCurrency(summary?.netProfitThisMonth)} />}</StatisticCard>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <StatisticCard title="Pending Orders">{isSummaryLoading ? <Skeleton.Input active size="large" /> : <Statistic title="Pending Orders" value={summary?.pendingOrders ?? 0} />}</StatisticCard>
        </Col>
        <Col xs={24} md={8}>
          <StatisticCard title="Active Workers">{isSummaryLoading ? <Skeleton.Input active size="large" /> : <Statistic title="Active Workers" value={summary?.activeWorkers ?? 0} />}</StatisticCard>
        </Col>
        <Col xs={24} md={8}>
          <StatisticCard title="Salary Due This Saturday">{isSummaryLoading ? <Skeleton.Input active size="large" /> : <Statistic title="Salary Due This Saturday" value={formatCurrency(summary?.totalSalaryDueThisSaturday)} />}</StatisticCard>
        </Col>
        <Col xs={24} md={8}>
          <Card>
            {isSummaryLoading ? (
              <Skeleton.Input active size="large" />
            ) : (
              <Statistic
                title="Low / Out of Stock Items"
                value={`${summary?.inventoryItemsLowStock ?? 0} / ${summary?.inventoryItemsOutOfStock ?? 0}`}
                valueStyle={{ color: (summary?.inventoryItemsLowStock ?? 0) > 0 ? '#cf1322' : undefined }}
              />
            )}
          </Card>
        </Col>
      </Row>
      <Card title="Revenue vs Expenses">
        {seriesQuery.isError ? (
          <Alert type="warning" showIcon message="Could not load chart data." />
        ) : (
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
        )}
      </Card>
    </>
  );
}
