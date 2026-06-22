import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { App, Button, Drawer, Form, Input, InputNumber, Popconfirm, Select, Space, Table } from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import PageHeader from '../../../shared/components/PageHeader';
import StatusTag from '../../../shared/components/StatusTag';
import { ORDER_STATUSES } from '../../../shared/constants/appConstants';
import { PurchaseOrder } from '../../../shared/types/domain';
import { formatCurrency } from '../../../shared/utils/formatters';
import { listClients } from '../../clients/services/clientsService';
import { cancelPurchaseOrder, createPurchaseOrder, listPurchaseOrders, updatePurchaseOrder } from '../services/purchaseOrdersService';

export default function PurchaseOrdersPage() {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [clientId, setClientId] = useState<number | undefined>();
  const [status, setStatus] = useState<string | undefined>();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const ordersQuery = useQuery({ queryKey: ['purchase-orders', clientId, status], queryFn: () => listPurchaseOrders({ clientId, status }) });
  const clientsQuery = useQuery({ queryKey: ['clients'], queryFn: () => listClients({ isActive: true, limit: 100 }) });
  const createMutation = useMutation({
    mutationFn: createPurchaseOrder,
    onSuccess: async () => {
      message.success('Order created');
      setIsDrawerOpen(false);
      form.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
    }
  });

  const columns = useMemo<ColumnsType<PurchaseOrder>>(
    () => [
      { title: 'Order #', dataIndex: 'orderNumber' },
      { title: 'Client', render: (_, record) => record.client?.name },
      { title: 'Order Date', dataIndex: 'orderDate' },
      { title: 'Delivery Date', dataIndex: 'deliveryDate' },
      { title: 'Total', render: (_, record) => formatCurrency(record.totalAmount) },
      { title: 'Status', render: (_, record) => <StatusTag value={record.status} /> },
      {
        title: 'Actions',
        render: (_, record) => (
          <Space>
            <Select
              value={record.status}
              style={{ width: 160 }}
              options={ORDER_STATUSES.map((value) => ({ value, label: value }))}
              onChange={(nextStatus) => updatePurchaseOrder(record.id, { status: nextStatus }).then(() => queryClient.invalidateQueries({ queryKey: ['purchase-orders'] }))}
            />
            <Popconfirm title="Cancel order?" onConfirm={() => cancelPurchaseOrder(record.id).then(() => queryClient.invalidateQueries({ queryKey: ['purchase-orders'] }))}>
              <Button danger>Cancel</Button>
            </Popconfirm>
          </Space>
        )
      }
    ],
    [queryClient]
  );

  return (
    <>
      <PageHeader title="Purchase Orders" actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => setIsDrawerOpen(true)}>New Order</Button>} />
      <Space className="filter-row">
        <Select allowClear placeholder="Client" style={{ width: 220 }} options={(clientsQuery.data?.data ?? []).map((client) => ({ value: client.id, label: client.name }))} onChange={setClientId} />
        <Select allowClear placeholder="Status" style={{ width: 180 }} options={ORDER_STATUSES.map((value) => ({ value, label: value }))} onChange={setStatus} />
      </Space>
      <Table rowKey="id" columns={columns} dataSource={ordersQuery.data?.data ?? []} loading={ordersQuery.isLoading} />
      <Drawer title="New Order" open={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} width={760} extra={<Button type="primary" onClick={() => form.submit()}>Create Order</Button>}>
        <Form form={form} layout="vertical" initialValues={{ lineItems: [{}] }} onFinish={(values) => createMutation.mutate(values)}>
          <Form.Item name="clientId" label="Client" rules={[{ required: true }]}><Select options={(clientsQuery.data?.data ?? []).map((client) => ({ value: client.id, label: client.name }))} /></Form.Item>
          <Form.Item name="orderDate" label="Order Date" rules={[{ required: true }]}><Input type="date" /></Form.Item>
          <Form.Item name="deliveryDate" label="Delivery Date"><Input type="date" /></Form.Item>
          <Form.Item name="notes" label="Notes"><Input.TextArea rows={2} /></Form.Item>
          <Form.List name="lineItems">
            {(fields, { add, remove }) => (
              <Space direction="vertical" style={{ width: '100%' }}>
                {fields.map((field) => (
                  <Space key={field.key} align="baseline">
                    <Form.Item {...field} name={[field.name, 'productName']} rules={[{ required: true }]}><Input placeholder="Product Name" /></Form.Item>
                    <Form.Item {...field} name={[field.name, 'quantity']} rules={[{ required: true }]}><InputNumber min={0.01} precision={2} placeholder="Qty" /></Form.Item>
                    <Form.Item {...field} name={[field.name, 'unitPrice']} rules={[{ required: true }]}><InputNumber min={0} precision={2} placeholder="Unit Price" /></Form.Item>
                    <Button aria-label="Remove item" icon={<DeleteOutlined />} onClick={() => remove(field.name)} />
                  </Space>
                ))}
                <Button onClick={() => add()} icon={<PlusOutlined />}>Add Item</Button>
              </Space>
            )}
          </Form.List>
        </Form>
      </Drawer>
    </>
  );
}
