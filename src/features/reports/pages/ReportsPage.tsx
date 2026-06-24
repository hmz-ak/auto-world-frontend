import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';
import { App, Button, Card, Col, DatePicker, Descriptions, Row, Space, Spin, Statistic, Tag, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { endOfMonth, startOfMonth } from 'date-fns';
import dayjs, { type Dayjs } from 'dayjs';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import PageHeader from '../../../shared/components/PageHeader';
import { INVENTORY_SUB_CATEGORY_LABELS } from '../../../shared/constants/appConstants';
import { useQueryErrorNotifications } from '../../../shared/hooks/useQueryErrorNotifications';
import type { ExpenseCategoryTotal, MonthlySeriesPoint } from '../../../shared/types/domain';
import { formatCurrency, formatEnumLabel } from '../../../shared/utils/formatters';
import { getMonthlySeries, getProfitReport } from '../services/reportsService';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#A28AFF', '#FF6B9D', '#22C55E', '#F97316'];
const { RangePicker } = DatePicker;

type DateRange = [Dayjs, Dayjs];

function formatAxisCurrency(value: number): string {
  const amount = Number(value);

  if (Math.abs(amount) >= 1_000_000) {
    return `Rs ${(amount / 1_000_000).toLocaleString('en-PK', { maximumFractionDigits: 1 })}M`;
  }

  if (Math.abs(amount) >= 1_000) {
    return `Rs ${(amount / 1_000).toLocaleString('en-PK', { maximumFractionDigits: 0 })}K`;
  }

  return `Rs ${amount.toLocaleString('en-PK')}`;
}

function formatBreakdownLabel(value: string): string {
  return INVENTORY_SUB_CATEGORY_LABELS[value] ?? formatEnumLabel(value);
}

function getDefaultDateRange(): DateRange {
  return [dayjs(startOfMonth(new Date())), dayjs(endOfMonth(new Date()))];
}

function toApiRange(range: DateRange) {
  return {
    startDate: range[0].format('YYYY-MM-DD'),
    endDate: range[1].format('YYYY-MM-DD')
  };
}

function ExpenseTooltip({
  active,
  payload,
  total
}: {
  active?: boolean;
  payload?: Array<{ payload: ExpenseCategoryTotal; value: number }>;
  total: number;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  const item = payload[0].payload;
  const percentage = total > 0 ? (Number(item.total) / total) * 100 : 0;

  return (
    <Card size="small">
      <Typography.Text strong>{formatEnumLabel(item.category)}</Typography.Text>
      <br />
      <Typography.Text>{formatCurrency(item.total)}</Typography.Text>
      <br />
      <Typography.Text type="secondary">{percentage.toFixed(1)}%</Typography.Text>
    </Card>
  );
}

function MonthlyTooltip({
  active,
  payload,
  label
}: {
  active?: boolean;
  payload?: Array<{ dataKey: string; value: number; payload: MonthlySeriesPoint }>;
  label?: string;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  const point = payload[0].payload;

  return (
    <Card size="small">
      <Typography.Text strong>{label}</Typography.Text>
      <br />
      <Typography.Text>Revenue: {formatCurrency(point.revenue)}</Typography.Text>
      <br />
      <Typography.Text>Expenses: {formatCurrency(point.expenses)}</Typography.Text>
      <br />
      <Typography.Text>Net Profit: {formatCurrency(point.netProfit)}</Typography.Text>
    </Card>
  );
}

export default function ReportsPage() {
  const { notification } = App.useApp();
  const [filters, setFilters] = useState<{ startDate?: string; endDate?: string } | null>(null);
  const [dateRange, setDateRange] = useState<DateRange>(() => getDefaultDateRange());
  const reportQuery = useQuery({ queryKey: ['profit-report', filters], queryFn: () => getProfitReport(filters ?? {}), enabled: Boolean(filters) });
  const seriesQuery = useQuery({ queryKey: ['monthly-series', filters], queryFn: () => getMonthlySeries(filters ?? {}), enabled: Boolean(filters) });
  useQueryErrorNotifications(notification, [reportQuery, seriesQuery]);

  const report = reportQuery.data;
  const expenseBreakdown = report?.expenseBreakdown ?? [];
  const allExpenseBreakdown = useMemo(
    () => [...(report?.rawMaterialBreakdown ?? []), ...expenseBreakdown],
    [expenseBreakdown, report?.rawMaterialBreakdown]
  );
  const totalExpenseBreakdown = useMemo(
    () => allExpenseBreakdown.reduce((sum, item) => sum + Number(item.total), 0),
    [allExpenseBreakdown]
  );
  const isNetProfitPositive = Number(report?.netProfit ?? 0) >= 0;
  const isGenerating = Boolean(filters) && (reportQuery.isFetching || seriesQuery.isFetching);

  function handleRangeChange(range: null | [Dayjs | null, Dayjs | null]) {
    if (!range?.[0] || !range?.[1]) {
      setDateRange(getDefaultDateRange());
      return;
    }

    setDateRange([range[0], range[1]]);
  }

  function handleGenerateReport() {
    setFilters(toApiRange(dateRange));
  }

  return (
    <>
      <PageHeader title="Profit Reports" />
      <Space className="filter-row">
        <RangePicker allowClear value={dateRange} onChange={handleRangeChange} />
        <Button type="primary" loading={isGenerating} onClick={handleGenerateReport}>Generate Report</Button>
      </Space>

      {isGenerating && (
        <Card>
          <Space align="center" className="report-loading-content">
            <Spin size="large" />
          </Space>
        </Card>
      )}

      {report && !isGenerating && (
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <Card>
            <Row gutter={[16, 16]}>
              <Col xs={24} md={8}>
                <Statistic
                  title="Total Revenue"
                  value={report.totalRevenue}
                  formatter={(value) => formatCurrency(value as number)}
                  valueStyle={{ color: '#3f8600' }}
                />
              </Col>
              <Col xs={24} md={8}>
                <Statistic
                  title="Expenses"
                  value={report.totalExpenses}
                  formatter={(value) => formatCurrency(value as number)}
                  valueStyle={{ color: '#cf1322' }}
                />
              </Col>
              <Col xs={24} md={8}>
                <Statistic
                  title="Net Profit"
                  value={report.netProfit}
                  prefix={isNetProfitPositive ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
                  formatter={(value) => formatCurrency(value as number)}
                  valueStyle={{ color: isNetProfitPositive ? '#3f8600' : '#cf1322' }}
                />
              </Col>
            </Row>
          </Card>

          <Descriptions bordered size="middle" layout="horizontal" column={1}>
            <Descriptions.Item label="Total Revenue">{formatCurrency(report.totalRevenue)}</Descriptions.Item>
            <Descriptions.Item label="- Raw Materials">({formatCurrency(report.totalRawMaterialCost)})</Descriptions.Item>
            <Descriptions.Item label="Gross Profit">{formatCurrency(report.grossProfit)}</Descriptions.Item>
            <Descriptions.Item label="- Operating Expenses">({formatCurrency(report.totalOperatingExpenses)})</Descriptions.Item>
            <Descriptions.Item label="Total Expenses">({formatCurrency(report.totalExpenses)})</Descriptions.Item>
            <Descriptions.Item label="Net Profit / (Loss)">
              <Typography.Text strong style={{ color: isNetProfitPositive ? '#3f8600' : '#cf1322' }}>
                {formatCurrency(report.netProfit)}
              </Typography.Text>
            </Descriptions.Item>
          </Descriptions>

          <Card title="Raw Materials">
            {report.rawMaterialBreakdown.length > 0 ? (
              <Space wrap>
                {report.rawMaterialBreakdown.map((row) => (
                  <Tag key={row.category} color="red">
                    {formatBreakdownLabel(row.category)}: {formatCurrency(row.total)}
                  </Tag>
                ))}
              </Space>
            ) : (
              <Typography.Text type="secondary">No raw material costs in this date range.</Typography.Text>
            )}
          </Card>

          <Card title="Expense Breakdown">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart width={400} height={300}>
                <Pie data={allExpenseBreakdown} dataKey="total" nameKey="category" outerRadius={100}>
                  {allExpenseBreakdown.map((entry, index) => (
                    <Cell key={entry.category} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Legend
                  formatter={(value) => {
                    const row = allExpenseBreakdown.find((item) => item.category === value);
                    return `${formatBreakdownLabel(String(value))}: ${formatCurrency(row?.total)}`;
                  }}
                />
                <Tooltip content={<ExpenseTooltip total={totalExpenseBreakdown} />} />
              </PieChart>
            </ResponsiveContainer>
          </Card>

          <Card title="Revenue vs Expenses">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={seriesQuery.data ?? []} margin={{ top: 12, right: 24, bottom: 8, left: 24 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis width={72} tickMargin={8} tickFormatter={formatAxisCurrency} />
                <Tooltip content={<MonthlyTooltip />} />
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
