import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Drawer, Form, Input, InputNumber, Select, Space, Typography } from 'antd';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { KAMANI_TYPES_BY_CLIENT } from '../../../shared/constants/appConstants';
import { useQueryErrorNotifications } from '../../../shared/hooks/useQueryErrorNotifications';
import type { ManufacturingItem, PurchaseOrder, ReceiptItem } from '../../../shared/types/domain';
import { notifyApiError } from '../../../shared/utils/apiErrors';
import { formatCurrency } from '../../../shared/utils/formatters';
import { listClients } from '../../clients/services/clientsService';
import { getPurchaseOrder, listPurchaseOrders } from '../../purchase-orders/services/purchaseOrdersService';
import { createReceipt } from '../services/receiptsService';

interface ReceiptDrawerProps {
  isOpen: boolean;
  preselectedPurchaseOrderId?: number | null;
  processSheetItems?: ManufacturingItem[] | null;
  onClose: () => void;
  onCreated?: () => void | Promise<void>;
}

interface ReceiptFormValues {
  clientId?: number;
  purchaseOrderId?: number;
  issueDate?: string;
  taxAmount?: number;
  carRegistrationNumber?: string;
  notes?: string;
  lineItems?: ReceiptItem[];
}

interface LoadedOrderState {
  id: number;
  orderNumber: string;
}

function mapOrderItems(order: PurchaseOrder, processSheetItems: ManufacturingItem[] | null): ReceiptItem[] {
  if (processSheetItems?.length) {
    return processSheetItems.map((sheetItem) => {
      const orderItem = (order.items ?? []).find((item) => item.productName === sheetItem.kamaniType);
      return {
        description: sheetItem.kamaniType,
        quantity: Number(sheetItem.quantity),
        unitPrice: Number(orderItem?.unitPrice ?? 0)
      };
    });
  }

  return (order.items ?? []).map((item) => ({
    description: item.productName,
    quantity: Number(item.quantity),
    unitPrice: Number(item.unitPrice)
  }));
}

function toCreateReceiptPayload(values: ReceiptFormValues): Record<string, unknown> {
  return {
    clientId: values.clientId,
    purchaseOrderId: values.purchaseOrderId,
    issueDate: values.issueDate,
    taxAmount: values.taxAmount,
    carRegistrationNumber: values.carRegistrationNumber,
    notes: values.notes,
    lineItems: (values.lineItems ?? []).map((item) => ({
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice
    }))
  };
}

export default function ReceiptDrawer({
  isOpen,
  preselectedPurchaseOrderId = null,
  processSheetItems = null,
  onClose,
  onCreated
}: ReceiptDrawerProps) {
  const [form] = Form.useForm<ReceiptFormValues>();
  const { message, notification } = App.useApp();
  const queryClient = useQueryClient();
  const [loadedOrder, setLoadedOrder] = useState<LoadedOrderState | null>(null);
  const [isLoadingOrder, setIsLoadingOrder] = useState(false);
  const watchedReceiptClientId = Form.useWatch('clientId', form);

  const clientsQuery = useQuery({
    queryKey: ['clients'],
    queryFn: () => listClients({ isActive: true, limit: 100 })
  });
  const purchaseOrdersQuery = useQuery({
    queryKey: ['purchase-orders', 'receipt-options', watchedReceiptClientId],
    queryFn: () => listPurchaseOrders({ limit: 100, clientId: watchedReceiptClientId })
  });
  useQueryErrorNotifications(notification, [clientsQuery, purchaseOrdersQuery]);
  const clientById = useMemo(
    () => new Map((clientsQuery.data?.data ?? []).map((client) => [client.id, client])),
    [clientsQuery.data?.data]
  );
  const selectedReceiptClientName = watchedReceiptClientId ? clientById.get(watchedReceiptClientId)?.name : undefined;
  const kamaniProductOptions = useMemo(
    () =>
      (KAMANI_TYPES_BY_CLIENT[selectedReceiptClientName ?? ''] ?? []).map((item) => ({
        value: item.kamaniType,
        label: `${item.kamaniType} (${item.weightKg} kg)`
      })),
    [selectedReceiptClientName]
  );

  const createMutation = useMutation({
    mutationFn: (values: ReceiptFormValues) => createReceipt(toCreateReceiptPayload(values)),
    onSuccess: async () => {
      message.success('Receipt created');
      form.resetFields();
      setLoadedOrder(null);
      await queryClient.invalidateQueries({ queryKey: ['receipts'] });
      await queryClient.invalidateQueries({ queryKey: ['revenue'] });
      await queryClient.invalidateQueries({ queryKey: ['revenue-summary'] });
      await onCreated?.();
      onClose();
    },
    onError: (error) => notifyApiError(notification, error)
  });

  const handlePurchaseOrderChange = useCallback(
    async (purchaseOrderId?: number | null) => {
      if (!purchaseOrderId) {
        setLoadedOrder(null);
        form.setFieldsValue({ purchaseOrderId: undefined, lineItems: [] });
        return;
      }

      setIsLoadingOrder(true);
      try {
        const order = await getPurchaseOrder(purchaseOrderId);
        form.setFieldsValue({
          purchaseOrderId: order.id,
          clientId: order.client.id,
          lineItems: mapOrderItems(order, processSheetItems)
        });
        setLoadedOrder({ id: order.id, orderNumber: order.orderNumber });
      } catch (error) {
        notifyApiError(notification, error);
      } finally {
        setIsLoadingOrder(false);
      }
    },
    [form, notification, processSheetItems]
  );

  const handleClientChange = useCallback(() => {
    const currentLineItems = (form.getFieldValue('lineItems') ?? [{}]) as ReceiptItem[];
    setLoadedOrder(null);
    form.setFieldsValue({
      purchaseOrderId: undefined,
      lineItems: currentLineItems.map((item) => ({ ...item, description: undefined }))
    });
  }, [form]);

  const handleClose = useCallback(() => {
    form.resetFields();
    setLoadedOrder(null);
    onClose();
  }, [form, onClose]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    form.resetFields();
    form.setFieldsValue({ taxAmount: 0, lineItems: [{}] });
    setLoadedOrder(null);

    if (preselectedPurchaseOrderId) {
      void handlePurchaseOrderChange(preselectedPurchaseOrderId);
    }
  }, [form, handlePurchaseOrderChange, isOpen, preselectedPurchaseOrderId]);

  return (
    <Drawer
      title="New Receipt"
      open={isOpen}
      onClose={handleClose}
      width={760}
      extra={
        <Button type="primary" loading={createMutation.isPending} onClick={() => form.submit()}>
          Create Receipt
        </Button>
      }
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ taxAmount: 0, lineItems: [{}] }}
        onFinish={(values) => createMutation.mutate(values)}
      >
        <Form.Item name="clientId" label="Client" rules={[{ required: true }]}>
          <Select
            options={(clientsQuery.data?.data ?? []).map((client) => ({
              value: client.id,
              label: client.name
            }))}
            loading={clientsQuery.isLoading}
            onChange={handleClientChange}
          />
        </Form.Item>

        <Form.Item name="purchaseOrderId" label="Link to Purchase Order" rules={[{ required: true }]}>
          <Select
            loading={purchaseOrdersQuery.isLoading || isLoadingOrder}
            options={(purchaseOrdersQuery.data?.data ?? [])
              .filter((order) => order.status === 'COMPLETED')
              .map((order) => ({
                value: order.id,
                label: `${order.orderNumber} - ${order.clientName}`
              }))}
            onChange={handlePurchaseOrderChange}
          />
        </Form.Item>

        <Form.Item name="issueDate" label="Issue Date" rules={[{ required: true }]}>
          <Input type="date" />
        </Form.Item>
        <Form.Item name="taxAmount" label="Tax">
          <InputNumber min={0} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="carRegistrationNumber" label="Car Registration No.">
          <Input placeholder="LES-7986" />
        </Form.Item>
        <Form.Item name="notes" label="Notes">
          <Input.TextArea rows={2} />
        </Form.Item>

        {loadedOrder && (
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message={`Line items loaded from Purchase Order ${loadedOrder.orderNumber}. You can edit them before saving.`}
          />
        )}

        <Form.List name="lineItems">
          {(fields, { add, remove }) => (
            <Space direction="vertical" style={{ width: '100%' }}>
              {fields.map(({ key, name, ...restField }) => (
                <Space key={key} align="baseline" wrap>
                  <Form.Item
                    {...restField}
                    name={[name, 'description']}
                    rules={[{ required: true, message: 'Description is required' }]}
                  >
                    <Select
                      disabled={!selectedReceiptClientName || kamaniProductOptions.length === 0}
                      placeholder={selectedReceiptClientName ? 'Kamani Type' : 'Select client first'}
                      showSearch
                      optionFilterProp="label"
                      style={{ width: 260 }}
                      options={kamaniProductOptions}
                    />
                  </Form.Item>
                  <Form.Item
                    {...restField}
                    name={[name, 'quantity']}
                    rules={[{ required: true, message: 'Quantity is required' }]}
                  >
                    <InputNumber min={0.01} precision={2} placeholder="Qty" />
                  </Form.Item>
                  <Form.Item
                    {...restField}
                    name={[name, 'unitPrice']}
                    rules={[{ required: true, message: 'Unit price is required' }]}
                  >
                    <InputNumber min={0} precision={2} placeholder="Unit Price" />
                  </Form.Item>
                  <Form.Item shouldUpdate noStyle>
                    {({ getFieldValue }) => {
                      const item = getFieldValue(['lineItems', name]) as ReceiptItem | undefined;
                      const totalPrice = Number(item?.quantity ?? 0) * Number(item?.unitPrice ?? 0);
                      return <Typography.Text>{formatCurrency(totalPrice)}</Typography.Text>;
                    }}
                  </Form.Item>
                  <Button aria-label="Remove receipt item" icon={<DeleteOutlined />} onClick={() => remove(name)} />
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
  );
}
