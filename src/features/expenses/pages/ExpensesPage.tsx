import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { App, Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table } from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import PageHeader from '../../../shared/components/PageHeader';
import StatusTag from '../../../shared/components/StatusTag';
import { EXPENSE_CATEGORIES } from '../../../shared/constants/appConstants';
import { Expense } from '../../../shared/types/domain';
import { formatCurrency } from '../../../shared/utils/formatters';
import { createExpense, deleteExpense, getExpensesSummary, listExpenses, updateExpense } from '../services/expensesService';

export default function ExpensesPage() {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [category, setCategory] = useState<string | undefined>();
  const expensesQuery = useQuery({ queryKey: ['expenses', category], queryFn: () => listExpenses({ category }) });
  const summaryQuery = useQuery({ queryKey: ['expenses-summary', category], queryFn: () => getExpensesSummary({ category }) });
  const saveMutation = useMutation({
    mutationFn: (values: Record<string, unknown>) => editingExpense ? updateExpense(editingExpense.id, values) : createExpense(values),
    onSuccess: async () => {
      message.success('Expense saved');
      setIsModalOpen(false);
      setEditingExpense(null);
      form.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['expenses'] });
      await queryClient.invalidateQueries({ queryKey: ['expenses-summary'] });
    }
  });
  const columns = useMemo<ColumnsType<Expense>>(
    () => [
      { title: 'Date', dataIndex: 'expenseDate' },
      { title: 'Category', render: (_, record) => <StatusTag value={record.category} /> },
      { title: 'Description', dataIndex: 'description' },
      { title: 'Amount', render: (_, record) => formatCurrency(record.amount) },
      { title: 'Notes', dataIndex: 'notes' },
      {
        title: 'Actions',
        render: (_, record) => (
          <Space>
            <Button aria-label="Edit expense" icon={<EditOutlined />} onClick={() => { setEditingExpense(record); form.setFieldsValue(record); setIsModalOpen(true); }} />
            <Popconfirm title="Delete expense?" onConfirm={() => deleteExpense(record.id).then(() => queryClient.invalidateQueries({ queryKey: ['expenses'] }))}>
              <Button aria-label="Delete expense" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          </Space>
        )
      }
    ],
    [form, queryClient]
  );

  return (
    <>
      <PageHeader title="Expenses" actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalOpen(true)}>Add Expense</Button>} />
      <Space className="filter-row">
        <Select allowClear placeholder="Category" style={{ width: 220 }} options={EXPENSE_CATEGORIES.map((value) => ({ value, label: value }))} onChange={setCategory} />
      </Space>
      <Card className="filter-row">Total Expenses: {formatCurrency(summaryQuery.data?.totalExpenses)}</Card>
      <Table rowKey="id" columns={columns} dataSource={expensesQuery.data?.data ?? []} loading={expensesQuery.isLoading} />
      <Modal title={editingExpense ? 'Edit Expense' : 'Add Expense'} open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={(values) => saveMutation.mutate(values)}>
          <Form.Item name="expenseDate" label="Expense Date" rules={[{ required: true }]}><Input type="date" /></Form.Item>
          <Form.Item name="category" label="Category" rules={[{ required: true }]}><Select options={EXPENSE_CATEGORIES.map((value) => ({ value, label: value }))} /></Form.Item>
          <Form.Item name="description" label="Description" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="amount" label="Amount" rules={[{ required: true }]}><InputNumber min={0} precision={2} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="notes" label="Notes"><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}
