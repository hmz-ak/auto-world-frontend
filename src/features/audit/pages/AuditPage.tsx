import { DeleteOutlined, EyeOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Alert,
  App,
  Button,
  Card,
  DatePicker,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Typography
} from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs, { Dayjs } from 'dayjs';
import PageHeader from '../../../shared/components/PageHeader';
import {
  KAMANI_TYPES_BY_CLIENT,
  RAW_MATERIAL_SIZE_LABELS
} from '../../../shared/constants/appConstants';
import { useQueryErrorNotifications } from '../../../shared/hooks/useQueryErrorNotifications';
import { AuditLog, ManufacturingItem } from '../../../shared/types/domain';
import { notifyApiError } from '../../../shared/utils/apiErrors';
import { formatDate } from '../../../shared/utils/formatters';
import { tableLocale } from '../../../shared/utils/tableLocale';
import {
  createManufacturingRecord,
  getManufacturingRecord,
  listManufacturingClients,
  listManufacturingRecords,
  listRawMaterialInventory
} from '../services/auditService';

interface KamaniLineFormValue {
  kamaniType?: string;
  quantity?: number;
}

interface ManufacturingFormValues {
  clientId?: number;
  rawMaterialInventoryItemId?: number;
  productionDate?: Dayjs;
  notes?: string;
  kamaniItems?: KamaniLineFormValue[];
}

interface ManufacturingPreviewRow extends KamaniLineFormValue {
  key: string;
  unitWeight: number;
  totalWeight: number;
}

function formatKg(value: number | string | null | undefined): string {
  return `${Number(value ?? 0).toLocaleString('en-PK', { maximumFractionDigits: 2 })} kg`;
}

function getRawMaterialLabel(name: string, rawMaterialSize?: string | null): string {
  const sizeLabel = rawMaterialSize ? RAW_MATERIAL_SIZE_LABELS[rawMaterialSize] ?? rawMaterialSize : null;
  return sizeLabel ? `${name} (${sizeLabel})` : name;
}

export default function AuditPage() {
  const [form] = Form.useForm<ManufacturingFormValues>();
  const { message, notification } = App.useApp();
  const queryClient = useQueryClient();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [viewingLog, setViewingLog] = useState<AuditLog | null>(null);
  const recordsQuery = useQuery({ queryKey: ['manufacturing'], queryFn: () => listManufacturingRecords() });
  const clientsQuery = useQuery({ queryKey: ['manufacturing-clients'], queryFn: listManufacturingClients });
  const rawMaterialsQuery = useQuery({ queryKey: ['raw-material-inventory'], queryFn: listRawMaterialInventory });
  const watchedClientId = Form.useWatch('clientId', form);
  const watchedRawMaterialId = Form.useWatch('rawMaterialInventoryItemId', form);
  const watchedProductionDate = Form.useWatch('productionDate', form);
  const watchedKamaniItems = Form.useWatch('kamaniItems', form) ?? [];

  useQueryErrorNotifications(notification, [recordsQuery, clientsQuery, rawMaterialsQuery]);

  const clientsById = useMemo(
    () => new Map((clientsQuery.data?.data ?? []).map((client) => [client.id, client])),
    [clientsQuery.data?.data]
  );
  const rawMaterialById = useMemo(
    () => new Map((rawMaterialsQuery.data?.data ?? []).map((item) => [item.id, item])),
    [rawMaterialsQuery.data?.data]
  );
  const selectedClientName = watchedClientId ? clientsById.get(watchedClientId)?.name : undefined;
  const selectedRawMaterial = watchedRawMaterialId ? rawMaterialById.get(watchedRawMaterialId) : undefined;
  const kamaniSpecs = useMemo(
    () => KAMANI_TYPES_BY_CLIENT[selectedClientName ?? ''] ?? [],
    [selectedClientName]
  );
  const kamaniSpecByType = useMemo(
    () => new Map(kamaniSpecs.map((item) => [item.kamaniType, item])),
    [kamaniSpecs]
  );
  const previewRows = useMemo<ManufacturingPreviewRow[]>(
    () =>
      watchedKamaniItems.map((item, index) => {
        const spec = item?.kamaniType ? kamaniSpecByType.get(item.kamaniType) : undefined;
        const quantity = Number(item?.quantity ?? 0);
        const unitWeight = Number(spec?.weightKg ?? 0);
        return {
          key: `${index}-${item?.kamaniType ?? 'blank'}`,
          kamaniType: item?.kamaniType,
          quantity,
          unitWeight,
          totalWeight: unitWeight * quantity
        };
      }),
    [kamaniSpecByType, watchedKamaniItems]
  );
  const totalWeightConsumed = useMemo(
    () => previewRows.reduce((total, item) => total + item.totalWeight, 0),
    [previewRows]
  );
  const hasKamaniLines = useMemo(
    () => previewRows.some((item) => item.kamaniType && Number(item.quantity ?? 0) > 0),
    [previewRows]
  );
  const availableRawMaterial = Number(selectedRawMaterial?.availableQuantity ?? 0);
  const hasStockViolation = Boolean(selectedRawMaterial && totalWeightConsumed > availableRawMaterial);
  const isSubmitDisabled = !watchedClientId || !watchedRawMaterialId || !watchedProductionDate || !hasKamaniLines || hasStockViolation;

  const createMutation = useMutation({
    mutationFn: createManufacturingRecord,
    onSuccess: async (record) => {
      message.success(`Manufacturing record saved. ${formatKg(record.totalWeightConsumed)} consumed.`);
      setIsDrawerOpen(false);
      form.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['manufacturing'] });
      await queryClient.invalidateQueries({ queryKey: ['raw-material-inventory'] });
      await queryClient.invalidateQueries({ queryKey: ['inventory'] });
      await queryClient.invalidateQueries({ queryKey: ['inventory-summary'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });

  const columns = useMemo<ColumnsType<AuditLog>>(
    () => [
      { title: 'Batch #', dataIndex: 'batchNumber' },
      { title: 'Client', render: (_, record) => record.clientName ?? '-' },
      {
        title: 'Raw Material',
        render: (_, record) => {
          const consumedItem = record.consumedItems?.[0];
          return consumedItem ? getRawMaterialLabel(consumedItem.inventoryItemName, consumedItem.rawMaterialSize) : '-';
        }
      },
      {
        title: 'Kamani Types',
        render: (_, record) => (record.manufacturingItems ?? []).map((item) => `${item.kamaniType} × ${item.quantity}`).join(', ') || '-'
      },
      { title: 'Total Weight', render: (_, record) => formatKg(record.totalWeightConsumed) },
      { title: 'Production Date', render: (_, record) => formatDate(record.productionDate) },
      {
        title: 'Actions',
        render: (_, record) => (
          <Button aria-label="View manufacturing details" icon={<EyeOutlined />} onClick={() => handleView(record.id)} />
        )
      }
    ],
    []
  );

  const detailRows = useMemo(
    () => (viewingLog?.manufacturingItems ?? []).map((item, index) => ({ ...item, rowKey: `${index}-${item.kamaniType}` })),
    [viewingLog?.manufacturingItems]
  );

  const handleOpenDrawer = () => {
    form.resetFields();
    form.setFieldsValue({ productionDate: dayjs(), kamaniItems: [{}] });
    setIsDrawerOpen(true);
  };

  const handleView = async (id: number) => {
    try {
      setViewingLog(await getManufacturingRecord(id));
    } catch (error) {
      notifyApiError(notification, error);
    }
  };

  const handleClientChange = () => {
    form.setFieldsValue({ kamaniItems: [{}] });
  };

  const handleSubmit = (values: ManufacturingFormValues) => {
    if (hasStockViolation) {
      notification.error({
        message: 'Insufficient raw material',
        description: `Available stock is ${formatKg(availableRawMaterial)}.`,
        placement: 'topRight',
        duration: 4
      });
      return;
    }

    const kamaniItems = (values.kamaniItems ?? [])
      .filter((item): item is Required<KamaniLineFormValue> => Boolean(item.kamaniType && Number(item.quantity ?? 0) > 0))
      .map((item) => ({ kamaniType: item.kamaniType, quantity: Number(item.quantity) }));

    createMutation.mutate({
      clientId: values.clientId,
      rawMaterialInventoryItemId: values.rawMaterialInventoryItemId,
      productionDate: values.productionDate?.format('YYYY-MM-DD'),
      notes: values.notes,
      kamaniItems
    });
  };

  return (
    <>
      <PageHeader
        title="Manufacturing"
        actions={<Button type="primary" icon={<PlusOutlined />} onClick={handleOpenDrawer}>Consume Raw Material</Button>}
      />
      <Table
        rowKey="id"
        columns={columns}
        dataSource={recordsQuery.data?.data ?? []}
        loading={recordsQuery.isLoading}
        pagination={{ total: recordsQuery.data?.meta.total }}
        locale={tableLocale('No manufacturing records found.')}
      />
      <Drawer
        title="Consume Raw Material"
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        width={820}
        extra={
          <Popconfirm
            title="Confirm raw material consumption"
            description="The calculated weight will be deducted from available raw material stock permanently."
            onConfirm={() => form.submit()}
            disabled={isSubmitDisabled}
            okText="Confirm"
            cancelText="Cancel"
          >
            <Button type="primary" disabled={isSubmitDisabled} loading={createMutation.isPending}>Confirm Consumption</Button>
          </Popconfirm>
        }
      >
        <Form form={form} layout="vertical" initialValues={{ productionDate: dayjs(), kamaniItems: [{}] }} onFinish={handleSubmit}>
          <Form.Item name="clientId" label="Select Client" rules={[{ required: true }]}>
            <Select
              placeholder="New Asia or Pak Star"
              options={(clientsQuery.data?.data ?? []).map((client) => ({ value: client.id, label: client.name }))}
              loading={clientsQuery.isLoading}
              onChange={handleClientChange}
            />
          </Form.Item>
          <Form.Item name="rawMaterialInventoryItemId" label="Select Raw Material & Size" rules={[{ required: true }]}>
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Select available raw material"
              loading={rawMaterialsQuery.isLoading}
              options={(rawMaterialsQuery.data?.data ?? []).map((item) => ({
                value: item.id,
                label: `${getRawMaterialLabel(item.name, item.rawMaterialSize)} - ${formatKg(item.availableQuantity)} available`
              }))}
            />
          </Form.Item>
          {selectedRawMaterial && (
            <Typography.Text type="secondary">
              Available: {formatKg(selectedRawMaterial.availableQuantity)}
            </Typography.Text>
          )}
          <Form.Item name="productionDate" label="Production Date" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Typography.Title level={5}>Select Kamani Types & Quantities</Typography.Title>
          {!selectedClientName && (
            <Alert type="info" showIcon message="Select a client to load that client's kamani types." style={{ marginBottom: 12 }} />
          )}
          <Form.List name="kamaniItems">
            {(fields, { add, remove }) => (
              <Space direction="vertical" style={{ width: '100%' }}>
                {fields.map(({ key, name, ...restField }) => {
                  const row = previewRows[name];
                  return (
                    <Space key={key} align="baseline" wrap>
                      <Form.Item {...restField} name={[name, 'kamaniType']} rules={[{ required: true }]} style={{ marginBottom: 0 }}>
                        <Select
                          disabled={!selectedClientName}
                          placeholder="Kamani Type"
                          style={{ width: 220 }}
                          options={kamaniSpecs.map((item) => ({
                            value: item.kamaniType,
                            label: `${item.kamaniType} (${formatKg(item.weightKg)})`
                          }))}
                        />
                      </Form.Item>
                      <Form.Item {...restField} name={[name, 'quantity']} rules={[{ required: true }]} style={{ marginBottom: 0 }}>
                        <InputNumber min={1} precision={0} placeholder="Quantity" style={{ width: 140 }} />
                      </Form.Item>
                      <Typography.Text type="secondary" style={{ width: 190 }}>
                        {row?.kamaniType ? `Weight: ${formatKg(row.unitWeight)} each` : 'Weight: -'}
                      </Typography.Text>
                      <Typography.Text strong style={{ width: 180 }}>
                        Total: {formatKg(row?.totalWeight)}
                      </Typography.Text>
                      <Button aria-label="Remove kamani type" icon={<DeleteOutlined />} onClick={() => remove(name)} />
                    </Space>
                  );
                })}
                <Button onClick={() => add()} icon={<PlusOutlined />} disabled={!selectedClientName}>Add Kamani Type</Button>
              </Space>
            )}
          </Form.List>
          <Card style={{ marginTop: 16 }}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Typography.Text strong>Total weight consumed: {formatKg(totalWeightConsumed)}</Typography.Text>
              {hasStockViolation && (
                <Alert
                  type="warning"
                  showIcon
                  message={`Exceeds available raw material. Max: ${formatKg(availableRawMaterial)}`}
                />
              )}
            </Space>
          </Card>
        </Form>
      </Drawer>
      <Modal title="Manufacturing Details" open={Boolean(viewingLog)} onCancel={() => setViewingLog(null)} footer={null} width={760}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Typography.Text strong>{viewingLog?.batchNumber}</Typography.Text>
          <Typography.Text>Client: {viewingLog?.clientName ?? '-'}</Typography.Text>
          <Typography.Text>
            Raw Material: {
              viewingLog?.consumedItems?.[0]
                ? getRawMaterialLabel(viewingLog.consumedItems[0].inventoryItemName, viewingLog.consumedItems[0].rawMaterialSize)
                : '-'
            }
          </Typography.Text>
          <Table
            rowKey="rowKey"
            dataSource={detailRows}
            columns={[
              { title: 'Kamani Type', dataIndex: 'kamaniType' },
              { title: 'Quantity', dataIndex: 'quantity' },
              { title: 'Weight / Type', render: (_, record: ManufacturingItem) => formatKg(record.unitWeight) },
              { title: 'Total Weight', render: (_, record: ManufacturingItem) => formatKg(record.totalWeight) }
            ]}
            pagination={false}
            locale={tableLocale('No kamani lines found.')}
          />
          <Typography.Text strong>Total Weight Consumed: {formatKg(viewingLog?.totalWeightConsumed)}</Typography.Text>
        </Space>
      </Modal>
    </>
  );
}
