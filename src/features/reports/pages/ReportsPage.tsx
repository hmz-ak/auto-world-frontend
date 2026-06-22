import { Button, Card, Col, Input, Row, Space, Statistic, Table } from 'antd';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import PageHeader from '../../../shared/components/PageHeader';
import { formatCurrency } from '../../../shared/utils/formatters';
import { getMonthlySeries, getProfitReport } from '../services/reportsService';

export default function ReportsPage() {
  const [filters, setFilters] = useState<{ startDate?: string; endDate?: string } | null>(null);
  const [draftStartDate, setDraftStartDate] = useState<string | undefined>();
  const [draftEndDate, setDraftEndDate] = useState<string | undefined>();
  const reportQuery = useQuery({ queryKey: ['profit-report', filters], queryFn: () => getProfitReport(filters ?? {}), enabled: Boolean(filters) });
  const seriesQuery = useQuery({ queryKey: ['monthly-series', filters], queryFn: () => getMonthlySeries(filters ?? {}), enabled: Boolean(filters) });
  const report = reportQuery.data;
  const expenseBreakdown = (report?.expenseBreakdown as Array<{ category: string; total: number }> | undefined) ?? [];

  return (
    <>
      <PageHeader title="Profit Reports" />
      <Space className="filter-row">
        <Input type="date" onChange={(event) => setDraftStartDate(event.target.value || undefined)} />
        <Input type="date" onChange={(event) => setDraftEndDate(event.target.value || undefined)} />
        <Button type="primary" onClick={() => setFilters({ startDate: draftStartDate, endDate: draftEndDate })}>Generate Report</Button>
      </Space>
      {report && (
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <Row gutter={[16, 16]}>
            <Col xs={24} md={8}><Card><Statistic title="Total Revenue" value={formatCurrency(report.totalRevenue as number)} /></Card></Col>
            <Col xs={24} md={8}><Card><Statistic title="Total Expenses" value={formatCurrency(report.totalOperatingExpenses as number)} /></Card></Col>
            <Col xs={24} md={8}><Card><Statistic title="Net Profit" value={formatCurrency(report.netProfit as number)} /></Card></Col>
          </Row>
          <Card title="Profit Breakdown">
            <Table
              rowKey="label"
              pagination={false}
              dataSource={[
                { label: 'Total Revenue', value: report.totalRevenue },
                { label: '- Raw Material Cost', value: report.totalRawMaterialCost },
                { label: 'Gross Profit', value: report.grossProfit },
                { label: '- Operating Expenses', value: report.totalOperatingExpenses },
                { label: 'Net Profit', value: report.netProfit }
              ]}
              columns={[{ title: 'Metric', dataIndex: 'label' }, { title: 'Amount', render: (_, record) => formatCurrency(record.value as number) }]}
            />
          </Card>
          <Card title="Expense Breakdown">
            <ResponsiveContainer width="100%" height={280}>
              <PieChart><Pie data={expenseBreakdown} dataKey="total" nameKey="category" outerRadius={100} fill="#1677ff" /><Tooltip /></PieChart>
            </ResponsiveContainer>
          </Card>
          <Card title="Revenue vs Expenses">
            <ResponsiveContainer width="100%" height={300}>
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
        </Space>
      )}
    </>
  );
}
