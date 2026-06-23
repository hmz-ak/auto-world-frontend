import { CloseCircleOutlined, DeleteOutlined, EyeOutlined, PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Drawer, Form, Input, InputNumber, Popconfirm, Select, Space, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useCallback, useMemo, useState } from 'react';
import PageHeader from '../../../shared/components/PageHeader';
import StatusTag from '../../../shared/components/StatusTag';
import { KAMANI_TYPES_BY_CLIENT, ORDER_STATUSES } from '../../../shared/constants/appConstants';
import { useQueryErrorNotifications } from '../../../shared/hooks/useQueryErrorNotifications';
import type { PurchaseOrderListItem } from '../../../shared/types/domain';
import { notifyApiError } from '../../../shared/utils/apiErrors';
import { formatCurrency } from '../../../shared/utils/formatters';
import { tableLocale } from '../../../shared/utils/tableLocale';
import { listClients } from '../../clients/services/clientsService';
import { ReceiptDrawer } from '../../receipts';
import PurchaseOrderDetailModal from '../components/PurchaseOrderDetailModal';
import { cancelPurchaseOrder, createPurchaseOrder, listPurchaseOrders } from '../services/purchaseOrdersService';

interface PurchaseOrderLineItemFormValue {
  productName?: string;
  quantity?: number;
  unitPrice?: number;
}

interface PurchaseOrderFormValues {
  clientId?: number;
  lineItems?: PurchaseOrderLineItemFormValue[];
}

export default function PurchaseOrdersPage() {
  const [form] = Form.useForm<PurchaseOrderFormValues>();
  const { message, notification } = App.useApp();
  const queryClient = useQueryClient();
  const [clientId, setClientId] = useState<number | undefined>();
  const [status, setStatus] = useState<string | undefined>();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [receiptOrderId, setReceiptOrderId] = useState<number | null>(null);
  const [isReceiptDrawerOpen, setIsReceiptDrawerOpen] = useState(false);

  const ordersQuery = useQuery({
    queryKey: ['purchase-orders', clientId, status],
    queryFn: () => listPurchaseOrders({ clientId, status })
  });
  const clientsQuery = useQuery({
    queryKey: ['clients'],
    queryFn: () => listClients({ isActive: true, limit: 100 })
  });
  useQueryErrorNotifications(notification, [ordersQuery, clientsQuery]);
  const watchedOrderClientId = Form.useWatch('clientId', form);
  const clientById = useMemo(
    () => new Map((clientsQuery.data?.data ?? []).map((client) => [client.id, client])),
    [clientsQuery.data?.data]
  );
  const selectedOrderClientName = watchedOrderClientId ? clientById.get(watchedOrderClientId)?.name : undefined;
  const kamaniProductOptions = useMemo(
    () =>
      (KAMANI_TYPES_BY_CLIENT[selectedOrderClientName ?? ''] ?? []).map((item) => ({
        value: item.kamaniType,
        label: `${item.kamaniType} (${item.weightKg} kg)`
      })),
    [selectedOrderClientName]
  );

  const createMutation = useMutation({
    mutationFn: createPurchaseOrder,
    onSuccess: async () => {
      message.success('Order created');
      setIsDrawerOpen(false);
      form.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      await queryClient.invalidateQueries({ queryKey: ['manufacturing'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });

  const cancelMutation = useMutation({
    mutationFn: cancelPurchaseOrder,
    onSuccess: async () => {
      message.success('Order cancelled');
      await queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });

  const handleGenerateReceipt = useCallback((orderId: number) => {
    setSelectedOrderId(null);
    setReceiptOrderId(orderId);
    setIsReceiptDrawerOpen(true);
  }, []);

  const handleReceiptDrawerClose = useCallback(() => {
    setIsReceiptDrawerOpen(false);
    setReceiptOrderId(null);
  }, []);

  const handleOrderClientChange = useCallback(() => {
    const currentLineItems = (form.getFieldValue('lineItems') ?? [{}]) as PurchaseOrderLineItemFormValue[];
    form.setFieldValue(
      'lineItems',
      currentLineItems.map((item) => ({ ...item, productName: undefined }))
    );
  }, [form]);

  const columns = useMemo<ColumnsType<PurchaseOrderListItem>>(
    () => [
      { title: 'Order #', dataIndex: 'orderNumber' },
      { title: 'Client', dataIndex: 'clientName' },
      { title: 'Order Date', dataIndex: 'orderDate' },
      { title: 'Delivery Date', render: (_, record) => record.deliveryDate ?? '-' },
      { title: 'Items', dataIndex: 'itemCount' },
      { title: 'Total', render: (_, record) => formatCurrency(record.totalAmount) },
      { title: 'Status', render: (_, record) => <StatusTag value={record.status} /> },
      {
        title: 'Actions',
        render: (_, record) => (
          <Space>
            <Button aria-label="View purchase order" icon={<EyeOutlined />} onClick={() => setSelectedOrderId(record.id)} />
            <Popconfirm
              title={`Cancel order ${record.orderNumber}? This cannot be undone.`}
              onConfirm={() => cancelMutation.mutate(record.id)}
              okText="Yes, cancel"
              cancelText="Cancel"
              okButtonProps={{ danger: true }}
            >
              <Button
                aria-label="Cancel order"
                danger
                disabled={record.status === 'COMPLETED' || record.status === 'CANCELLED'}
                icon={<CloseCircleOutlined />}
                loading={cancelMutation.isPending}
              />
            </Popconfirm>
          </Space>
        )
      }
    ],
    [cancelMutation]
  );

  return (
    <>
      <PageHeader
        title="Purchase Orders"
        actions={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsDrawerOpen(true)}>
            New Order
          </Button>
        }
      />

      <Space className="filter-row">
        <Select
          allowClear
          placeholder="Client"
          style={{ width: 220 }}
          options={(clientsQuery.data?.data ?? []).map((client) => ({ value: client.id, label: client.name }))}
          onChange={setClientId}
        />
        <Select
          allowClear
          placeholder="Status"
          style={{ width: 180 }}
          options={ORDER_STATUSES.map((value) => ({ value, label: value }))}
          onChange={setStatus}
        />
      </Space>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={ordersQuery.data?.data ?? []}
        loading={ordersQuery.isLoading}
        locale={tableLocale('No purchase orders found for the selected filters.')}
      />

      <Drawer
        title="New Order"
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        width={760}
        extra={
          <Button type="primary" loading={createMutation.isPending} onClick={() => form.submit()}>
            Create Order
          </Button>
        }
      >
        <Form form={form} layout="vertical" initialValues={{ lineItems: [{}] }} onFinish={(values) => createMutation.mutate(values as Record<string, unknown>)}>
          <Form.Item name="clientId" label="Client" rules={[{ required: true }]}>
            <Select
              options={(clientsQuery.data?.data ?? []).map((client) => ({ value: client.id, label: client.name }))}
              onChange={handleOrderClientChange}
            />
          </Form.Item>
          <Form.Item name="orderDate" label="Order Date" rules={[{ required: true }]}>
            <Input type="date" />
          </Form.Item>
          <Form.Item name="deliveryDate" label="Delivery Date">
            <Input type="date" />
          </Form.Item>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.List name="lineItems">
            {(fields, { add, remove }) => (
              <Space direction="vertical" style={{ width: '100%' }}>
                {fields.map(({ key, name, ...restField }) => (
                  <Space key={key} align="baseline" wrap>
                    <Form.Item {...restField} name={[name, 'productName']} rules={[{ required: true }]}>
                      <Select
                        disabled={!selectedOrderClientName || kamaniProductOptions.length === 0}
                        placeholder={selectedOrderClientName ? 'Kamani Type' : 'Select client first'}
                        showSearch
                        optionFilterProp="label"
                        style={{ width: 260 }}
                        options={kamaniProductOptions}
                      />
                    </Form.Item>
                    <Form.Item {...restField} name={[name, 'quantity']} rules={[{ required: true }, { type: 'number', min: 0.01, message: 'Quantity must be greater than 0' }]}>
                      <InputNumber min={0.01} precision={2} placeholder="Qty" />
                    </Form.Item>
                    <Form.Item {...restField} name={[name, 'unitPrice']} rules={[{ required: true }, { type: 'number', min: 0.01, message: 'Unit price must be greater than 0' }]}>
                      <InputNumber min={0.01} precision={2} placeholder="Unit Price" />
                    </Form.Item>
                    <Button aria-label="Remove item" icon={<DeleteOutlined />} onClick={() => remove(name)} />
                  </Space>
                ))}
                <Button onClick={() => add()} icon={<PlusOutlined />}>
                  Add Item
                </Button>
              </Space>
            )}
          </Form.List>
        </Form>
      </Drawer>

      <PurchaseOrderDetailModal
        isOpen={Boolean(selectedOrderId)}
        orderId={selectedOrderId}
        onClose={() => setSelectedOrderId(null)}
        onGenerateReceipt={handleGenerateReceipt}
      />

      <ReceiptDrawer
        isOpen={isReceiptDrawerOpen}
        preselectedPurchaseOrderId={receiptOrderId}
        onClose={handleReceiptDrawerClose}
      />
    </>
  );
}
