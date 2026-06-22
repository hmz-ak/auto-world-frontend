import { DeleteOutlined, EyeOutlined, PlusOutlined } from '@ant-design/icons';
import { App, Button, Drawer, Form, Input, InputNumber, Modal, Select, Space, Table } from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import PageHeader from '../../../shared/components/PageHeader';
import { AuditLog } from '../../../shared/types/domain';
import { listInventory } from '../../inventory/services/inventoryService';
import { listPurchaseOrders } from '../../purchase-orders/services/purchaseOrdersService';
import { createAuditLog, getAuditLog, listAuditLogs } from '../services/auditService';

export default function AuditPage() {
  const [form] = Form.useForm();
  const { message, modal } = App.useApp();
  const queryClient = useQueryClient();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [viewingLog, setViewingLog] = useState<AuditLog | null>(null);
  const logsQuery = useQuery({ queryKey: ['audit'], queryFn: () => listAuditLogs() });
  const inventoryQuery = useQuery({ queryKey: ['inventory-options'], queryFn: () => listInventory({ limit: 100 }) });
  const ordersQuery = useQuery({ queryKey: ['purchase-order-options'], queryFn: () => listPurchaseOrders({ limit: 100 }) });
  const createMutation = useMutation({
    mutationFn: createAuditLog,
    onSuccess: async () => {
      message.success('Production batch logged');
      setIsDrawerOpen(false);
      form.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['audit'] });
      await queryClient.invalidateQueries({ queryKey: ['inventory'] });
    }
  });
  const columns = useMemo<ColumnsType<AuditLog>>(
    () => [
      { title: 'Batch #', dataIndex: 'batchNumber' },
      { title: 'Product Produced', dataIndex: 'productProduced' },
      { title: 'Qty Produced', dataIndex: 'quantityProduced' },
      { title: 'Production Date', dataIndex: 'productionDate' },
      { title: 'Linked Order', render: (_, record) => record.linkedOrder?.orderNumber ?? '-' },
      { title: 'Items Consumed', render: (_, record) => record.items?.length ?? 0 },
      { title: 'Actions', render: (_, record) => <Button aria-label="View audit details" icon={<EyeOutlined />} onClick={() => getAuditLog(record.id).then(setViewingLog)} /> }
    ],
    []
  );

  const handleSubmit = (values: Record<string, unknown>) => {
    modal.confirm({
      title: 'Confirm inventory deduction',
      content: 'The selected quantities will be deducted from available stock permanently.',
      onOk: () => createMutation.mutate(values)
    });
  };

  return (
    <>
      <PageHeader title="Audit" actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => setIsDrawerOpen(true)}>Log Production Batch</Button>} />
      <Table rowKey="id" columns={columns} dataSource={logsQuery.data?.data ?? []} loading={logsQuery.isLoading} />
      <Drawer title="Log Production Batch" open={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} width={760} extra={<Button type="primary" onClick={() => form.submit()}>Save Batch</Button>}>
        <Form form={form} layout="vertical" initialValues={{ items: [{}] }} onFinish={handleSubmit}>
          <Form.Item name="productProduced" label="Product Produced" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="quantityProduced" label="Quantity Produced" rules={[{ required: true }]}><InputNumber min={0.01} precision={2} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="productionDate" label="Production Date" rules={[{ required: true }]}><Input type="date" /></Form.Item>
          <Form.Item name="linkedOrderId" label="Link to Order"><Select allowClear options={(ordersQuery.data?.data ?? []).map((order) => ({ value: order.id, label: order.orderNumber }))} /></Form.Item>
          <Form.Item name="notes" label="Notes"><Input.TextArea rows={2} /></Form.Item>
          <Form.List name="items">
            {(fields, { add, remove }) => (
              <Space direction="vertical" style={{ width: '100%' }}>
                {fields.map(({ key, name, ...restField }) => (
                  <Space key={key} align="baseline">
                    <Form.Item {...restField} name={[name, 'inventoryItemId']} rules={[{ required: true }]}><Select style={{ width: 280 }} placeholder="Inventory Item" options={(inventoryQuery.data?.data ?? []).map((item) => ({ value: item.id, label: `${item.name} (${item.availableQuantity} ${item.unit} available)` }))} /></Form.Item>
                    <Form.Item {...restField} name={[name, 'quantityConsumed']} rules={[{ required: true }]}><InputNumber min={0.01} precision={2} placeholder="Quantity" /></Form.Item>
                    <Button aria-label="Remove consumed item" icon={<DeleteOutlined />} onClick={() => remove(name)} />
                  </Space>
                ))}
                <Button onClick={() => add()} icon={<PlusOutlined />}>Add Consumed Item</Button>
              </Space>
            )}
          </Form.List>
        </Form>
      </Drawer>
      <Modal title="Batch Details" open={Boolean(viewingLog)} onCancel={() => setViewingLog(null)} footer={null}>
        <Table
          rowKey="id"
          dataSource={viewingLog?.items ?? []}
          columns={[
            { title: 'Inventory Item', render: (_, record) => record.inventoryItem.name },
            { title: 'Quantity Consumed', dataIndex: 'quantityConsumed' }
          ]}
          pagination={false}
        />
      </Modal>
    </>
  );
}
