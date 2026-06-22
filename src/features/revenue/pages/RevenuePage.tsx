import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { App, Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Typography } from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import PageHeader from '../../../shared/components/PageHeader';
import { RevenueEntry } from '../../../shared/types/domain';
import { formatCurrency } from '../../../shared/utils/formatters';
import { listClients } from '../../clients/services/clientsService';
import { createRevenue, deleteRevenue, getRevenueSummary, listRevenue, updateRevenue } from '../services/revenueService';

export default function RevenuePage() {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [editingEntry, setEditingEntry] = useState<RevenueEntry | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [startDate, setStartDate] = useState<string | undefined>();
  const [endDate, setEndDate] = useState<string | undefined>();
  const entriesQuery = useQuery({ queryKey: ['revenue', startDate, endDate], queryFn: () => listRevenue({ startDate, endDate }) });
  const summaryQuery = useQuery({ queryKey: ['revenue-summary', startDate, endDate], queryFn: () => getRevenueSummary({ startDate, endDate }) });
  const clientsQuery = useQuery({ queryKey: ['clients'], queryFn: () => listClients({ isActive: true, limit: 100 }) });
  const saveMutation = useMutation({
    mutationFn: (values: Record<string, unknown>) => editingEntry ? updateRevenue(editingEntry.id, values) : createRevenue(values),
    onSuccess: async () => {
      message.success('Revenue saved');
      setIsModalOpen(false);
      setEditingEntry(null);
      form.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['revenue'] });
      await queryClient.invalidateQueries({ queryKey: ['revenue-summary'] });
    }
  });
  const columns = useMemo<ColumnsType<RevenueEntry>>(
    () => [
      { title: 'Date', dataIndex: 'revenueDate' },
      { title: 'Client', render: (_, record) => record.client?.name ?? '-' },
      { title: 'Description', dataIndex: 'description' },
      { title: 'Amount', render: (_, record) => formatCurrency(record.amount) },
      { title: 'Linked Receipt', render: (_, record) => record.receipt?.receiptNumber ?? '-' },
      {
        title: 'Actions',
        render: (_, record) => (
          <Space>
            <Button aria-label="Edit revenue" icon={<EditOutlined />} onClick={() => { setEditingEntry(record); form.setFieldsValue({ ...record, clientId: record.client?.id }); setIsModalOpen(true); }} />
            <Popconfirm title="Delete revenue entry?" onConfirm={() => deleteRevenue(record.id).then(() => queryClient.invalidateQueries({ queryKey: ['revenue'] }))}>
              <Button aria-label="Delete revenue" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          </Space>
        )
      }
    ],
    [form, queryClient]
  );

  return (
    <>
      <PageHeader title="Revenue" actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalOpen(true)}>Add Revenue Entry</Button>} />
      <Space className="filter-row">
        <Input type="date" onChange={(event) => setStartDate(event.target.value || undefined)} />
        <Input type="date" onChange={(event) => setEndDate(event.target.value || undefined)} />
      </Space>
      <Typography.Title level={4}>Total Revenue: {formatCurrency(summaryQuery.data?.totalRevenue)}</Typography.Title>
      <Table rowKey="id" columns={columns} dataSource={entriesQuery.data?.data ?? []} loading={entriesQuery.isLoading} />
      <Modal title={editingEntry ? 'Edit Revenue' : 'Add Revenue Entry'} open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={(values) => saveMutation.mutate(values)}>
          <Form.Item name="revenueDate" label="Revenue Date" rules={[{ required: true }]}><Input type="date" /></Form.Item>
          <Form.Item name="amount" label="Amount" rules={[{ required: true }]}><InputNumber min={0} precision={2} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="description" label="Description" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="clientId" label="Client"><Select allowClear options={(clientsQuery.data?.data ?? []).map((client) => ({ value: client.id, label: client.name }))} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}
