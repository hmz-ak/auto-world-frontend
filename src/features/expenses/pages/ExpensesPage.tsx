import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Card, DatePicker, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { endOfMonth, startOfMonth } from 'date-fns';
import dayjs, { type Dayjs } from 'dayjs';
import { useMemo, useState } from 'react';
import PageHeader from '../../../shared/components/PageHeader';
import { EXPENSE_CATEGORIES } from '../../../shared/constants/appConstants';
import { EXPENSE_CATEGORY_COLORS } from '../../../shared/constants/expense-colors';
import { useQueryErrorNotifications } from '../../../shared/hooks/useQueryErrorNotifications';
import type { Expense } from '../../../shared/types/domain';
import { notifyApiError } from '../../../shared/utils/apiErrors';
import { formatCurrency } from '../../../shared/utils/formatters';
import { tableLocale } from '../../../shared/utils/tableLocale';
import { createExpense, deleteExpense, getExpensesSummary, listExpenses, updateExpense } from '../services/expensesService';

const { RangePicker } = DatePicker;

type DateRange = [Dayjs, Dayjs];

interface ExpenseFormValues {
  expenseDate?: Dayjs;
  category: string;
  description: string;
  amount: number;
  notes?: string;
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

function toExpensePayload(values: ExpenseFormValues): Record<string, unknown> {
  return {
    ...values,
    expenseDate: values.expenseDate?.format('YYYY-MM-DD')
  };
}

export default function ExpensesPage() {
  const [form] = Form.useForm<ExpenseFormValues>();
  const { message, notification } = App.useApp();
  const queryClient = useQueryClient();
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [category, setCategory] = useState<string | undefined>();
  const [dateRange, setDateRange] = useState<DateRange>(() => getDefaultDateRange());
  const apiRange = useMemo(() => toApiRange(dateRange), [dateRange]);
  const expenseParams = useMemo(() => ({ ...apiRange, category }), [apiRange, category]);

  const expensesQuery = useQuery({
    queryKey: ['expenses', expenseParams],
    queryFn: () => listExpenses(expenseParams)
  });
  const summaryQuery = useQuery({
    queryKey: ['expenses-summary', expenseParams],
    queryFn: () => getExpensesSummary(expenseParams)
  });
  useQueryErrorNotifications(notification, [expensesQuery, summaryQuery]);

  const saveMutation = useMutation({
    mutationFn: (values: ExpenseFormValues) =>
      editingExpense ? updateExpense(editingExpense.id, toExpensePayload(values)) : createExpense(toExpensePayload(values)),
    onSuccess: async () => {
      message.success('Expense saved.');
      setIsModalOpen(false);
      setEditingExpense(null);
      form.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['expenses'] });
      await queryClient.invalidateQueries({ queryKey: ['expenses-summary'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });
  const deleteMutation = useMutation({
    mutationFn: deleteExpense,
    onSuccess: async () => {
      message.success('Expense deleted.');
      await queryClient.invalidateQueries({ queryKey: ['expenses'] });
      await queryClient.invalidateQueries({ queryKey: ['expenses-summary'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });

  const handleRangeChange = (range: null | [Dayjs | null, Dayjs | null]) => {
    if (!range?.[0] || !range?.[1]) {
      setDateRange(getDefaultDateRange());
      return;
    }

    setDateRange([range[0], range[1]]);
  };

  const handleAdd = () => {
    setEditingExpense(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const handleEdit = (expense: Expense) => {
    setEditingExpense(expense);
    form.setFieldsValue({
      ...expense,
      amount: Number(expense.amount),
      expenseDate: dayjs(expense.expenseDate),
      notes: expense.notes ?? undefined
    });
    setIsModalOpen(true);
  };

  const columns = useMemo<ColumnsType<Expense>>(
    () => [
      { title: 'Date', dataIndex: 'expenseDate' },
      { title: 'Category', render: (_, record) => <Tag color={EXPENSE_CATEGORY_COLORS[record.category] ?? 'default'}>{record.category}</Tag> },
      { title: 'Description', dataIndex: 'description' },
      { title: 'Amount', render: (_, record) => formatCurrency(record.amount) },
      { title: 'Notes', dataIndex: 'notes' },
      {
        title: 'Actions',
        render: (_, record) => (
          <Space>
            <Button aria-label="Edit expense" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
            <Popconfirm
              title="Delete this expense entry?"
              onConfirm={() => deleteMutation.mutate(record.id)}
              okText="Yes, delete"
              cancelText="Cancel"
              okButtonProps={{ danger: true }}
            >
              <Button aria-label="Delete expense" danger icon={<DeleteOutlined />} loading={deleteMutation.isPending} />
            </Popconfirm>
          </Space>
        )
      }
    ],
    [deleteMutation]
  );

  return (
    <>
      <PageHeader title="Expenses" actions={<Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>Add Expense</Button>} />
      <Space className="filter-row" wrap>
        <Select allowClear placeholder="Category" style={{ width: 220 }} options={EXPENSE_CATEGORIES.map((value) => ({ value, label: value }))} onChange={setCategory} />
        <RangePicker allowClear value={dateRange} onChange={handleRangeChange} />
      </Space>
      <Card className="filter-row">
        <Space direction="vertical" size="small">
          <Typography.Title level={4} style={{ margin: 0 }}>Total Expenses: {formatCurrency(summaryQuery.data?.totalExpenses)}</Typography.Title>
          <Space wrap>
            {(summaryQuery.data?.byCategory ?? []).map((row) => (
              <Tag key={row.category} color={EXPENSE_CATEGORY_COLORS[row.category] ?? 'default'}>{row.category}: {formatCurrency(row.total)}</Tag>
            ))}
          </Space>
        </Space>
      </Card>
      <Table rowKey="id" columns={columns} dataSource={expensesQuery.data?.data ?? []} loading={expensesQuery.isLoading} locale={tableLocale('No expenses found for the selected date range.')} />
      <Modal title={editingExpense ? 'Edit Expense' : 'Add Expense'} open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()} confirmLoading={saveMutation.isPending}>
        <Form form={form} layout="vertical" onFinish={(values) => saveMutation.mutate(values)}>
          <Form.Item name="expenseDate" label="Expense Date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="category" label="Category" rules={[{ required: true }]}><Select options={EXPENSE_CATEGORIES.map((value) => ({ value, label: value }))} /></Form.Item>
          <Form.Item name="description" label="Description" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="amount" label="Amount" rules={[{ required: true }]}><InputNumber min={0} precision={2} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="notes" label="Notes"><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}
