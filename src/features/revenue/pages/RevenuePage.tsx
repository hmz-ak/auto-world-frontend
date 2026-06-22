import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Card, DatePicker, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { endOfMonth, startOfMonth } from 'date-fns';
import dayjs, { type Dayjs } from 'dayjs';
import { useMemo, useState } from 'react';
import PageHeader from '../../../shared/components/PageHeader';
import { useQueryErrorNotifications } from '../../../shared/hooks/useQueryErrorNotifications';
import type { RevenueEntry } from '../../../shared/types/domain';
import { notifyApiError } from '../../../shared/utils/apiErrors';
import { formatCurrency } from '../../../shared/utils/formatters';
import { tableLocale } from '../../../shared/utils/tableLocale';
import { listClients } from '../../clients/services/clientsService';
import { createRevenue, deleteRevenue, getRevenueSummary, listRevenue, updateRevenue } from '../services/revenueService';

const { RangePicker } = DatePicker;

type DateRange = [Dayjs, Dayjs];

interface RevenueFormValues {
  revenueDate?: Dayjs;
  amount: number;
  description: string;
  clientId?: number;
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

function toRevenuePayload(values: RevenueFormValues): Record<string, unknown> {
  return {
    ...values,
    revenueDate: values.revenueDate?.format('YYYY-MM-DD')
  };
}

export default function RevenuePage() {
  const [form] = Form.useForm<RevenueFormValues>();
  const { message, notification } = App.useApp();
  const queryClient = useQueryClient();
  const [editingEntry, setEditingEntry] = useState<RevenueEntry | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>(() => getDefaultDateRange());
  const apiRange = useMemo(() => toApiRange(dateRange), [dateRange]);

  const entriesQuery = useQuery({
    queryKey: ['revenue', apiRange.startDate, apiRange.endDate],
    queryFn: () => listRevenue(apiRange)
  });
  const summaryQuery = useQuery({
    queryKey: ['revenue-summary', apiRange.startDate, apiRange.endDate],
    queryFn: () => getRevenueSummary(apiRange)
  });
  const clientsQuery = useQuery({
    queryKey: ['clients'],
    queryFn: () => listClients({ isActive: true, limit: 100 })
  });
  useQueryErrorNotifications(notification, [entriesQuery, summaryQuery, clientsQuery]);

  const saveMutation = useMutation({
    mutationFn: (values: RevenueFormValues) =>
      editingEntry ? updateRevenue(editingEntry.id, toRevenuePayload(values)) : createRevenue(toRevenuePayload(values)),
    onSuccess: async () => {
      message.success('Revenue entry saved.');
      setIsModalOpen(false);
      setEditingEntry(null);
      form.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['revenue'] });
      await queryClient.invalidateQueries({ queryKey: ['revenue-summary'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });
  const deleteMutation = useMutation({
    mutationFn: deleteRevenue,
    onSuccess: async () => {
      message.success('Revenue entry deleted.');
      await queryClient.invalidateQueries({ queryKey: ['revenue'] });
      await queryClient.invalidateQueries({ queryKey: ['revenue-summary'] });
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
    setEditingEntry(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const handleEdit = (entry: RevenueEntry) => {
    setEditingEntry(entry);
    form.setFieldsValue({
      revenueDate: dayjs(entry.revenueDate),
      amount: Number(entry.amount),
      description: entry.description,
      clientId: entry.clientId ?? entry.client?.id
    });
    setIsModalOpen(true);
  };

  const columns = useMemo<ColumnsType<RevenueEntry>>(
    () => [
      { title: 'Date', dataIndex: 'revenueDate' },
      { title: 'Client', render: (_, record) => record.clientName ?? record.client?.name ?? '-' },
      { title: 'Description', dataIndex: 'description' },
      { title: 'Amount', render: (_, record) => formatCurrency(record.amount) },
      { title: 'Linked Receipt', render: (_, record) => record.receiptNumber ?? record.receipt?.receiptNumber ?? '-' },
      {
        title: 'Actions',
        render: (_, record) => (
          <Space>
            <Button aria-label="Edit revenue" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
            <Popconfirm
              title="Delete this revenue entry? The linked receipt (if any) will not be affected."
              onConfirm={() => deleteMutation.mutate(record.id)}
              okText="Yes, delete"
              cancelText="Cancel"
              okButtonProps={{ danger: true }}
            >
              <Button aria-label="Delete revenue" danger icon={<DeleteOutlined />} loading={deleteMutation.isPending} />
            </Popconfirm>
          </Space>
        )
      }
    ],
    [deleteMutation]
  );

  return (
    <>
      <PageHeader title="Revenue" actions={<Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>Add Revenue Entry</Button>} />
      <Space className="filter-row">
        <RangePicker allowClear value={dateRange} onChange={handleRangeChange} />
      </Space>
      <Card className="filter-row">
        <Typography.Title level={4} style={{ margin: 0 }}>Total Revenue: {formatCurrency(summaryQuery.data?.totalRevenue)}</Typography.Title>
      </Card>
      <Table rowKey="id" columns={columns} dataSource={entriesQuery.data?.data ?? []} loading={entriesQuery.isLoading} locale={tableLocale('No revenue entries for the selected date range.')} />
      <Modal title={editingEntry ? 'Edit Revenue' : 'Add Revenue Entry'} open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()} confirmLoading={saveMutation.isPending}>
        <Form form={form} layout="vertical" onFinish={(values) => saveMutation.mutate(values)}>
          <Form.Item name="revenueDate" label="Revenue Date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="amount" label="Amount" rules={[{ required: true }]}><InputNumber min={0} precision={2} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="description" label="Description" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="clientId" label="Client"><Select allowClear options={(clientsQuery.data?.data ?? []).map((client) => ({ value: client.id, label: client.name }))} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}
