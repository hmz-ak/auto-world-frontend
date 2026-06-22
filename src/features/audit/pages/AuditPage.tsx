import { DeleteOutlined, EyeOutlined, PlusOutlined } from '@ant-design/icons';
import { Alert, App, Button, Drawer, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Tooltip, Typography } from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import PageHeader from '../../../shared/components/PageHeader';
import { useQueryErrorNotifications } from '../../../shared/hooks/useQueryErrorNotifications';
import { AuditLog } from '../../../shared/types/domain';
import { notifyApiError } from '../../../shared/utils/apiErrors';
import { tableLocale } from '../../../shared/utils/tableLocale';
import { listInventory } from '../../inventory/services/inventoryService';
import { listPurchaseOrders } from '../../purchase-orders/services/purchaseOrdersService';
import { createAuditLog, getAuditLog, listAuditLogs } from '../services/auditService';

interface AuditItemFormValue {
  inventoryItemId?: number;
  quantityConsumed?: number;
}

interface AuditFormValues {
  items?: AuditItemFormValue[];
}

export default function AuditPage() {
  const [form] = Form.useForm<AuditFormValues>();
  const { notification } = App.useApp();
  const queryClient = useQueryClient();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [viewingLog, setViewingLog] = useState<AuditLog | null>(null);
  const logsQuery = useQuery({ queryKey: ['audit'], queryFn: () => listAuditLogs() });
  const inventoryQuery = useQuery({ queryKey: ['inventory-options'], queryFn: () => listInventory({ limit: 100 }) });
  const ordersQuery = useQuery({ queryKey: ['purchase-order-options'], queryFn: () => listPurchaseOrders({ limit: 100 }) });
  const watchedItems = Form.useWatch('items', form) ?? [];
  const inventoryById = useMemo(
    () => new Map((inventoryQuery.data?.data ?? []).map((item) => [item.id, item])),
    [inventoryQuery.data?.data]
  );
  const consumedByInventoryId = useMemo(() => {
    const totals = new Map<number, number>();
    watchedItems.forEach((item) => {
      if (!item?.inventoryItemId) {
        return;
      }
      totals.set(
        item.inventoryItemId,
        (totals.get(item.inventoryItemId) ?? 0) + Number(item.quantityConsumed ?? 0)
      );
    });
    return totals;
  }, [watchedItems]);
  const hasConsumedItems = useMemo(
    () => watchedItems.some((item) => item?.inventoryItemId && Number(item.quantityConsumed ?? 0) > 0),
    [watchedItems]
  );
  const hasStockViolation = useMemo(
    () =>
      watchedItems.some((item) => {
        if (!item?.inventoryItemId) {
          return false;
        }
        const inventoryItem = inventoryById.get(item.inventoryItemId);
        if (!inventoryItem) {
          return false;
        }
        return (consumedByInventoryId.get(item.inventoryItemId) ?? 0) > Number(inventoryItem.availableQuantity);
      }),
    [consumedByInventoryId, inventoryById, watchedItems]
  );
  useQueryErrorNotifications(notification, [logsQuery, inventoryQuery, ordersQuery]);
  const createMutation = useMutation({
    mutationFn: createAuditLog,
    onSuccess: async (_batch, values) => {
      const items = (values.items as AuditItemFormValue[] | undefined) ?? [];
      const totals = new Map<number, number>();
      items.forEach((item) => {
        if (!item.inventoryItemId) {
          return;
        }
        totals.set(item.inventoryItemId, (totals.get(item.inventoryItemId) ?? 0) + Number(item.quantityConsumed ?? 0));
      });
      const deductedItems = Array.from(totals.entries()).map(([inventoryItemId, quantity]) => {
        const inventoryItem = inventoryById.get(inventoryItemId);
        const availableQuantity = Number(inventoryItem?.availableQuantity ?? 0);
        const unit = inventoryItem?.unit ?? '';
        return `${inventoryItem?.name ?? 'Item'}: deducted ${quantity.toFixed(2)} ${unit}, new available ${(availableQuantity - quantity).toFixed(2)} ${unit}`;
      });

      notification.success({
        message: 'Production Batch Logged',
        description: deductedItems.length ? deductedItems.join('\n') : 'Inventory was deducted successfully.',
        placement: 'topRight',
        duration: 4
      });
      setIsDrawerOpen(false);
      form.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['audit'] });
      await queryClient.invalidateQueries({ queryKey: ['inventory'] });
      await queryClient.invalidateQueries({ queryKey: ['inventory-options'] });
    },
    onError: (error) => notifyApiError(notification, error)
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

  const handleSubmit = (values: AuditFormValues) => {
    if (hasStockViolation) {
      notification.error({
        message: 'Something went wrong',
        description: 'One or more consumed quantities exceed available stock.',
        placement: 'topRight',
        duration: 4
      });
      return;
    }

    createMutation.mutate(values as unknown as Record<string, unknown>);
  };

  return (
    <>
      <PageHeader title="Audit" actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => setIsDrawerOpen(true)}>Log Production Batch</Button>} />
      <Table rowKey="id" columns={columns} dataSource={logsQuery.data?.data ?? []} loading={logsQuery.isLoading} locale={tableLocale('No production batches logged yet.')} />
      <Drawer
        title="Log Production Batch"
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        width={760}
        extra={
          <Tooltip title={!hasConsumedItems ? 'Add at least one consumed inventory item before saving.' : ''}>
            <Popconfirm
              title="Confirm inventory deduction"
              description="The selected quantities will be deducted from available stock permanently."
              onConfirm={() => form.submit()}
              disabled={!hasConsumedItems || hasStockViolation}
              okText="Confirm"
              cancelText="Cancel"
            >
              <Button type="primary" disabled={!hasConsumedItems || hasStockViolation} loading={createMutation.isPending}>Save Batch</Button>
            </Popconfirm>
          </Tooltip>
        }
      >
        <Form form={form} layout="vertical" initialValues={{ items: [{}] }} onFinish={handleSubmit}>
          <Form.Item name="productProduced" label="Product Produced" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="quantityProduced" label="Quantity Produced" rules={[{ required: true }]}><InputNumber min={0.01} precision={2} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="productionDate" label="Production Date" rules={[{ required: true }]}><Input type="date" /></Form.Item>
          <Form.Item name="linkedOrderId" label="Link to Order"><Select allowClear options={(ordersQuery.data?.data ?? []).map((order) => ({ value: order.id, label: order.orderNumber }))} /></Form.Item>
          <Form.Item name="notes" label="Notes"><Input.TextArea rows={2} /></Form.Item>
          <Form.List name="items">
            {(fields, { add, remove }) => (
              <Space direction="vertical" style={{ width: '100%' }}>
                {fields.map(({ key, name, ...restField }) => {
                  const selectedInventoryId = watchedItems[name]?.inventoryItemId;
                  const selectedInventoryItem = selectedInventoryId ? inventoryById.get(selectedInventoryId) : undefined;
                  const availableQuantity = Number(selectedInventoryItem?.availableQuantity ?? 0);
                  const consumedQuantity = selectedInventoryId ? consumedByInventoryId.get(selectedInventoryId) ?? 0 : 0;
                  const isOverAvailable = Boolean(selectedInventoryItem && consumedQuantity > availableQuantity);
                  const unit = selectedInventoryItem?.unit?.toLowerCase() ?? '';

                  return (
                    <Space key={key} direction="vertical" style={{ width: '100%' }}>
                      <Space align="baseline" wrap>
                        <Space direction="vertical" size={2}>
                          <Form.Item {...restField} name={[name, 'inventoryItemId']} rules={[{ required: true }]} style={{ marginBottom: 0 }}>
                            <Select style={{ width: 280 }} placeholder="Inventory Item" options={(inventoryQuery.data?.data ?? []).map((item) => ({ value: item.id, label: `${item.name} (${item.availableQuantity} ${item.unit} available)` }))} />
                          </Form.Item>
                          {selectedInventoryItem && (
                            <Typography.Text type="secondary">
                              Available: {availableQuantity.toFixed(2)} {unit}
                            </Typography.Text>
                          )}
                        </Space>
                        <Form.Item {...restField} name={[name, 'quantityConsumed']} rules={[{ required: true }]} style={{ marginBottom: 0 }}>
                          <InputNumber min={0.01} max={selectedInventoryItem ? availableQuantity : undefined} precision={2} placeholder="Quantity" />
                        </Form.Item>
                        <Button aria-label="Remove consumed item" icon={<DeleteOutlined />} onClick={() => remove(name)} />
                      </Space>
                      {isOverAvailable && (
                        <Alert
                          type="warning"
                          showIcon
                          message={`Exceeds available stock. Max: ${availableQuantity.toFixed(2)} ${unit}`}
                        />
                      )}
                    </Space>
                  );
                })}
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
          locale={tableLocale('No consumed items found.')}
        />
      </Modal>
    </>
  );
}
