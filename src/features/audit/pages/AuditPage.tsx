import { DeleteOutlined, EyeOutlined, FileTextOutlined, PlusOutlined } from '@ant-design/icons';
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
  Tabs,
  Tag,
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
import {
  AuditLog,
  ManufacturingItem,
  ManufacturingProcessSheet,
  ManufacturingProcessStep
} from '../../../shared/types/domain';
import { notifyApiError } from '../../../shared/utils/apiErrors';
import { formatDate } from '../../../shared/utils/formatters';
import { tableLocale } from '../../../shared/utils/tableLocale';
import { ReceiptDrawer } from '../../receipts';
import {
  createManufacturingRecord,
  createManufacturingProcessSheet,
  getManufacturingRecord,
  listManufacturingProcessSheets,
  listManufacturingClients,
  listManufacturingRecords,
  listRawMaterialInventory,
  updateManufacturingProcessSheetStep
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

interface ProcessSheetFormValues {
  productionDate?: Dayjs;
  notes?: string;
  kamaniItems?: KamaniLineFormValue[];
}

interface ManufacturingPreviewRow extends KamaniLineFormValue {
  key: string;
  unitWeight: number;
  totalWeight: number;
}

interface ProcessStepRow extends ManufacturingProcessStep {
  rowKey: string;
  rowIndex: number;
}

function formatKg(value: number | string | null | undefined): string {
  return `${Number(value ?? 0).toLocaleString('en-PK', { maximumFractionDigits: 2 })} kg`;
}

function getRawMaterialLabel(name: string, rawMaterialSize?: string | null): string {
  const sizeLabel = rawMaterialSize ? RAW_MATERIAL_SIZE_LABELS[rawMaterialSize] ?? rawMaterialSize : null;
  return sizeLabel ? `${name} (${sizeLabel})` : name;
}

function getCurrentProcessPhase(processSteps: ManufacturingProcessStep[]): string {
  if (!processSteps.length) {
    return '-';
  }

  if (processSteps.every((step) => step.status === 'COMPLETED')) {
    return 'All phases completed';
  }

  const inProgressStep = processSteps.find((step) => step.status === 'IN_PROGRESS');
  if (inProgressStep) {
    return inProgressStep.label;
  }

  return 'Not started';
}

const PROCESS_STATUS_COLORS: Record<string, string> = {
  PENDING: 'default',
  IN_PROGRESS: 'orange',
  COMPLETED: 'green'
};

export default function AuditPage() {
  const [form] = Form.useForm<ManufacturingFormValues>();
  const [processSheetForm] = Form.useForm<ProcessSheetFormValues>();
  const { message, modal, notification } = App.useApp();
  const queryClient = useQueryClient();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [viewingLog, setViewingLog] = useState<AuditLog | null>(null);
  const [processSheetLog, setProcessSheetLog] = useState<ManufacturingProcessSheet | null>(null);
  const [isProcessSheetDrawerOpen, setIsProcessSheetDrawerOpen] = useState(false);
  const [processRawMaterialId, setProcessRawMaterialId] = useState<number | undefined>();
  const [receiptOrderId, setReceiptOrderId] = useState<number | null>(null);
  const [receiptSheetItems, setReceiptSheetItems] = useState<ManufacturingItem[] | null>(null);
  const [isReceiptDrawerOpen, setIsReceiptDrawerOpen] = useState(false);
  const recordsQuery = useQuery({ queryKey: ['manufacturing'], queryFn: () => listManufacturingRecords() });
  const clientsQuery = useQuery({ queryKey: ['manufacturing-clients'], queryFn: listManufacturingClients });
  const rawMaterialsQuery = useQuery({ queryKey: ['raw-material-inventory'], queryFn: listRawMaterialInventory });
  const processSheetsQuery = useQuery({
    queryKey: ['manufacturing-process-sheets', viewingLog?.id],
    queryFn: () => listManufacturingProcessSheets(Number(viewingLog?.id)),
    enabled: Boolean(viewingLog?.id)
  });
  const watchedClientId = Form.useWatch('clientId', form);
  const watchedRawMaterialId = Form.useWatch('rawMaterialInventoryItemId', form);
  const watchedProductionDate = Form.useWatch('productionDate', form);
  const watchedKamaniItems = Form.useWatch('kamaniItems', form) ?? [];
  const watchedSheetKamaniItems = Form.useWatch('kamaniItems', processSheetForm) ?? [];

  useQueryErrorNotifications(notification, [recordsQuery, clientsQuery, rawMaterialsQuery, processSheetsQuery]);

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
  const orderedItemByType = useMemo(
    () => new Map((viewingLog?.manufacturingItems ?? []).map((item) => [item.kamaniType, item])),
    [viewingLog?.manufacturingItems]
  );
  const allocatedQuantityByType = useMemo(() => {
    const allocated = new Map<string, number>();
    for (const sheet of processSheetsQuery.data ?? []) {
      for (const item of sheet.manufacturingItems) {
        allocated.set(item.kamaniType, Number(allocated.get(item.kamaniType) ?? 0) + Number(item.quantity));
      }
    }
    return allocated;
  }, [processSheetsQuery.data]);
  const remainingQuantityByType = useMemo(() => {
    const remaining = new Map<string, number>();
    for (const item of viewingLog?.manufacturingItems ?? []) {
      remaining.set(
        item.kamaniType,
        Math.max(0, Number(item.quantity) - Number(allocatedQuantityByType.get(item.kamaniType) ?? 0))
      );
    }
    return remaining;
  }, [allocatedQuantityByType, viewingLog?.manufacturingItems]);
  const sheetPreviewRows = useMemo<ManufacturingPreviewRow[]>(
    () =>
      watchedSheetKamaniItems.map((item, index) => {
        const orderedItem = item?.kamaniType ? orderedItemByType.get(item.kamaniType) : undefined;
        const quantity = Number(item?.quantity ?? 0);
        const unitWeight = Number(orderedItem?.unitWeight ?? 0);
        return {
          key: `${index}-${item?.kamaniType ?? 'blank'}`,
          kamaniType: item?.kamaniType,
          quantity,
          unitWeight,
          totalWeight: unitWeight * quantity
        };
      }),
    [orderedItemByType, watchedSheetKamaniItems]
  );
  const sheetTotalWeight = useMemo(
    () => sheetPreviewRows.reduce((total, item) => total + item.totalWeight, 0),
    [sheetPreviewRows]
  );
  const hasSheetLines = useMemo(
    () => sheetPreviewRows.some((item) => item.kamaniType && Number(item.quantity ?? 0) > 0),
    [sheetPreviewRows]
  );
  const hasSheetQuantityViolation = useMemo(
    () =>
      sheetPreviewRows.some((item) =>
        item.kamaniType
          ? Number(item.quantity ?? 0) > Number(remainingQuantityByType.get(item.kamaniType) ?? 0)
          : false
      ),
    [remainingQuantityByType, sheetPreviewRows]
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

  const createProcessSheetMutation = useMutation({
    mutationFn: ({ recordId, values }: { recordId: number; values: ProcessSheetFormValues }) => {
      const kamaniItems = (values.kamaniItems ?? [])
        .filter((item): item is Required<KamaniLineFormValue> => Boolean(item.kamaniType && Number(item.quantity ?? 0) > 0))
        .map((item) => ({ kamaniType: item.kamaniType, quantity: Number(item.quantity) }));
      return createManufacturingProcessSheet(recordId, {
        productionDate: values.productionDate?.format('YYYY-MM-DD'),
        notes: values.notes,
        kamaniItems
      });
    },
    onSuccess: async () => {
      message.success('Process sheet created');
      setIsProcessSheetDrawerOpen(false);
      processSheetForm.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['manufacturing-process-sheets', viewingLog?.id] });
      await queryClient.invalidateQueries({ queryKey: ['manufacturing'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });

  const updateProcessMutation = useMutation({
    mutationFn: ({
      sheetId,
      phase,
      status,
      rawMaterialInventoryItemId
    }: {
      sheetId: number;
      phase: string;
      status: string;
      rawMaterialInventoryItemId?: number;
    }) =>
      updateManufacturingProcessSheetStep(sheetId, { phase, status, rawMaterialInventoryItemId }),
    onSuccess: async (record) => {
      setProcessSheetLog(record);
      setProcessRawMaterialId(undefined);
      message.success('Process sheet updated');
      await queryClient.invalidateQueries({ queryKey: ['manufacturing'] });
      await queryClient.invalidateQueries({ queryKey: ['manufacturing-process-sheets', viewingLog?.id] });
      await queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      await queryClient.invalidateQueries({ queryKey: ['raw-material-inventory'] });
      await queryClient.invalidateQueries({ queryKey: ['inventory'] });
      await queryClient.invalidateQueries({ queryKey: ['inventory-summary'] });

      if (record.isReadyForReceipt && record.linkedOrderId) {
        modal.confirm({
          title: 'Manufacturing complete',
          content: `All phases are complete for ${record.linkedOrderNumber ?? 'this purchase order'}. Generate receipt now?`,
          okText: 'Generate Receipt',
          cancelText: 'Later',
          onOk: () => {
            setProcessSheetLog(null);
            setReceiptOrderId(record.linkedOrderId ?? null);
            setReceiptSheetItems(record.manufacturingItems);
            setIsReceiptDrawerOpen(true);
          }
        });
      }
    },
    onError: (error) => notifyApiError(notification, error)
  });

  const columns = useMemo<ColumnsType<AuditLog>>(
    () => [
      { title: 'Batch #', dataIndex: 'batchNumber' },
      { title: 'Client', render: (_, record) => record.clientName ?? '-' },
      { title: 'Linked PO', render: (_, record) => record.linkedOrderNumber ?? '-' },
      {
        title: 'Process Status',
        render: (_, record) => (
          <Tag color={PROCESS_STATUS_COLORS[record.manufacturingStatus ?? 'PENDING']}>
            {(record.manufacturingStatus ?? 'PENDING').replace(/_/g, ' ')}
          </Tag>
        )
      },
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
          <Space>
            <Button aria-label="View manufacturing details" icon={<EyeOutlined />} onClick={() => handleView(record.id)} />
            <Button aria-label="Open process sheets" icon={<FileTextOutlined />} onClick={() => handleView(record.id)} />
          </Space>
        )
      }
    ],
    []
  );
  const processSheetColumns = useMemo<ColumnsType<ManufacturingProcessSheet>>(
    () => [
      { title: 'Sheet #', dataIndex: 'sheetNumber' },
      {
        title: 'Status',
        render: (_, record) => (
          <Tag color={PROCESS_STATUS_COLORS[record.manufacturingStatus]}>
            {record.manufacturingStatus.replace(/_/g, ' ')}
          </Tag>
        )
      },
      {
        title: 'Current Phase',
        render: (_, record) => getCurrentProcessPhase(record.processSteps)
      },
      {
        title: 'Kamani Types',
        render: (_, record) => record.manufacturingItems.map((item) => `${item.kamaniType} × ${item.quantity}`).join(', ')
      },
      { title: 'Total Weight', render: (_, record) => formatKg(record.totalWeightConsumed) },
      {
        title: 'Raw Material',
        render: (_, record) => {
          const consumedItem = record.consumedItems?.[0];
          return consumedItem ? getRawMaterialLabel(consumedItem.inventoryItemName, consumedItem.rawMaterialSize) : '-';
        }
      },
      { title: 'Production Date', render: (_, record) => formatDate(record.productionDate) },
      {
        title: 'Actions',
        render: (_, record) => (
          <Button aria-label="Open process sheet" icon={<FileTextOutlined />} onClick={() => handleOpenProcessSheet(record)} />
        )
      }
    ],
    []
  );

  const detailRows = useMemo(
    () => (viewingLog?.manufacturingItems ?? []).map((item, index) => ({ ...item, rowKey: `${index}-${item.kamaniType}` })),
    [viewingLog?.manufacturingItems]
  );
  const processRows = useMemo(
    () => (processSheetLog?.processSteps ?? []).map((step, index) => ({ ...step, rowKey: step.phase, rowIndex: index })),
    [processSheetLog?.processSteps]
  );
  const hasInProgressStep = useMemo(
    () => processRows.some((step) => step.status === 'IN_PROGRESS'),
    [processRows]
  );
  const processSheetNeedsRawMaterial = Boolean(
    processSheetLog &&
      (processSheetLog.consumedItems?.length ?? 0) === 0 &&
      Number(processSheetLog.totalWeightConsumed ?? 0) > 0
  );
  const selectedProcessRawMaterial = processRawMaterialId ? rawMaterialById.get(processRawMaterialId) : undefined;
  const processRawMaterialHasStockViolation = Boolean(
    selectedProcessRawMaterial &&
      Number(selectedProcessRawMaterial.availableQuantity) < Number(processSheetLog?.totalWeightConsumed ?? 0)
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

  const handleOpenProcessSheet = (processSheet: ManufacturingProcessSheet) => {
    setProcessRawMaterialId(undefined);
    setProcessSheetLog(processSheet);
  };

  const handleOpenProcessSheetDrawer = () => {
    processSheetForm.resetFields();
    processSheetForm.setFieldsValue({ productionDate: dayjs(), kamaniItems: [{}] });
    setIsProcessSheetDrawerOpen(true);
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

  const handleProcessSheetSubmit = (values: ProcessSheetFormValues) => {
    if (!viewingLog) {
      return;
    }

    if (hasSheetQuantityViolation) {
      notification.warning({
        message: 'Quantity exceeds remaining order',
        description: 'Reduce the process sheet quantity to the remaining purchase order quantity.',
        placement: 'topRight',
        duration: 4
      });
      return;
    }

    createProcessSheetMutation.mutate({ recordId: viewingLog.id, values });
  };

  const handleProcessStepStatusChange = (phase: string, status: string) => {
    if (!processSheetLog) {
      return;
    }

    if (status === 'IN_PROGRESS' && processSheetNeedsRawMaterial && !processRawMaterialId) {
      notification.warning({
        message: 'Raw material required',
        description: 'Select the raw material inventory item before starting manufacturing.',
        placement: 'topRight',
        duration: 4
      });
      return;
    }

    updateProcessMutation.mutate({
      sheetId: processSheetLog.id,
      phase,
      status,
      rawMaterialInventoryItemId: status === 'IN_PROGRESS' ? processRawMaterialId : undefined
    });
  };

  const handleReceiptDrawerClose = () => {
    setIsReceiptDrawerOpen(false);
    setReceiptOrderId(null);
    setReceiptSheetItems(null);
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
      <Modal
        title="Manufacturing Details"
        open={Boolean(viewingLog)}
        onCancel={() => {
          setViewingLog(null);
          setIsProcessSheetDrawerOpen(false);
        }}
        footer={null}
        width={920}
      >
        <Tabs
          items={[
            {
              key: 'overview',
              label: 'Overview',
              children: (
                <Space direction="vertical" style={{ width: '100%' }}>
                  <Typography.Text strong>{viewingLog?.batchNumber}</Typography.Text>
                  <Typography.Text>Client: {viewingLog?.clientName ?? '-'}</Typography.Text>
                  <Typography.Text>Linked Purchase Order: {viewingLog?.linkedOrderNumber ?? '-'}</Typography.Text>
                  <Typography.Text>
                    Status:{' '}
                    <Tag color={PROCESS_STATUS_COLORS[viewingLog?.manufacturingStatus ?? 'PENDING']}>
                      {(viewingLog?.manufacturingStatus ?? 'PENDING').replace(/_/g, ' ')}
                    </Tag>
                  </Typography.Text>
                  <Table
                    rowKey="rowKey"
                    dataSource={detailRows}
                    columns={[
                      { title: 'Kamani Type', dataIndex: 'kamaniType' },
                      { title: 'Ordered Qty', dataIndex: 'quantity' },
                      { title: 'Allocated Qty', render: (_, record: ManufacturingItem) => allocatedQuantityByType.get(record.kamaniType) ?? 0 },
                      { title: 'Remaining Qty', render: (_, record: ManufacturingItem) => remainingQuantityByType.get(record.kamaniType) ?? 0 },
                      { title: 'Weight / Type', render: (_, record: ManufacturingItem) => formatKg(record.unitWeight) },
                      { title: 'Total Weight', render: (_, record: ManufacturingItem) => formatKg(record.totalWeight) }
                    ]}
                    pagination={false}
                    locale={tableLocale('No kamani lines found.')}
                  />
                  <Typography.Text strong>Total Order Weight: {formatKg(viewingLog?.totalWeightConsumed)}</Typography.Text>
                </Space>
              )
            },
            {
              key: 'process-sheets',
              label: 'Process Sheets',
              children: (
                <Space direction="vertical" style={{ width: '100%' }}>
                  <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenProcessSheetDrawer}>
                    Add Process Sheet
                  </Button>
                  <Table
                    rowKey="id"
                    columns={processSheetColumns}
                    dataSource={processSheetsQuery.data ?? []}
                    loading={processSheetsQuery.isLoading}
                    pagination={false}
                    locale={tableLocale('No process sheets found.')}
                  />
                </Space>
              )
            }
          ]}
        />
      </Modal>
      <Drawer
        title="New Process Sheet"
        open={isProcessSheetDrawerOpen}
        onClose={() => setIsProcessSheetDrawerOpen(false)}
        width={760}
        extra={
          <Button
            type="primary"
            loading={createProcessSheetMutation.isPending}
            disabled={!hasSheetLines || hasSheetQuantityViolation}
            onClick={() => processSheetForm.submit()}
          >
            Create Sheet
          </Button>
        }
      >
        <Form
          form={processSheetForm}
          layout="vertical"
          initialValues={{ productionDate: dayjs(), kamaniItems: [{}] }}
          onFinish={handleProcessSheetSubmit}
        >
          <Form.Item name="productionDate" label="Production Date" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.List name="kamaniItems">
            {(fields, { add, remove }) => (
              <Space direction="vertical" style={{ width: '100%' }}>
                {fields.map(({ key, name, ...restField }) => {
                  const row = sheetPreviewRows[name];
                  const remainingQuantity = row?.kamaniType
                    ? Number(remainingQuantityByType.get(row.kamaniType) ?? 0)
                    : 0;
                  const hasRowViolation = Boolean(row?.kamaniType && Number(row.quantity ?? 0) > remainingQuantity);
                  return (
                    <Space key={key} align="baseline" wrap>
                      <Form.Item {...restField} name={[name, 'kamaniType']} rules={[{ required: true }]} style={{ marginBottom: 0 }}>
                        <Select
                          placeholder="Kamani Type"
                          style={{ width: 220 }}
                          options={(viewingLog?.manufacturingItems ?? []).map((item) => ({
                            value: item.kamaniType,
                            label: `${item.kamaniType} (${remainingQuantityByType.get(item.kamaniType) ?? 0} remaining)`,
                            disabled: Number(remainingQuantityByType.get(item.kamaniType) ?? 0) <= 0
                          }))}
                        />
                      </Form.Item>
                      <Form.Item {...restField} name={[name, 'quantity']} rules={[{ required: true }]} style={{ marginBottom: 0 }}>
                        <InputNumber min={1} precision={0} max={remainingQuantity || undefined} placeholder="Quantity" style={{ width: 140 }} />
                      </Form.Item>
                      <Typography.Text type={hasRowViolation ? 'danger' : 'secondary'} style={{ width: 180 }}>
                        Remaining: {remainingQuantity}
                      </Typography.Text>
                      <Typography.Text strong style={{ width: 160 }}>
                        {formatKg(row?.totalWeight)}
                      </Typography.Text>
                      <Button aria-label="Remove kamani type" icon={<DeleteOutlined />} onClick={() => remove(name)} />
                    </Space>
                  );
                })}
                <Button onClick={() => add()} icon={<PlusOutlined />}>Add Kamani Type</Button>
              </Space>
            )}
          </Form.List>
          <Card style={{ marginTop: 16 }}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Typography.Text strong>Sheet weight: {formatKg(sheetTotalWeight)}</Typography.Text>
              {hasSheetQuantityViolation && (
                <Alert type="warning" showIcon message="One or more quantities exceed the remaining order quantity." />
              )}
            </Space>
          </Card>
        </Form>
      </Drawer>
      <Modal
        title="Process Sheet"
        open={Boolean(processSheetLog)}
        onCancel={() => {
          setProcessSheetLog(null);
          setProcessRawMaterialId(undefined);
        }}
        footer={null}
        width={900}
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <Typography.Text strong>{processSheetLog?.sheetNumber}</Typography.Text>
          <Typography.Text>Manufacturing Record: {processSheetLog?.manufacturingRecordNumber ?? '-'}</Typography.Text>
          <Typography.Text>Client: {processSheetLog?.clientName ?? '-'}</Typography.Text>
          <Typography.Text>Linked Purchase Order: {processSheetLog?.linkedOrderNumber ?? '-'}</Typography.Text>
          <Typography.Text>
            Kamani Types: {processSheetLog?.manufacturingItems.map((item) => `${item.kamaniType} × ${item.quantity}`).join(', ') ?? '-'}
          </Typography.Text>
          <Typography.Text>Total Sheet Weight: {formatKg(processSheetLog?.totalWeightConsumed)}</Typography.Text>
          <Typography.Text>
            Status:{' '}
            <Tag color={PROCESS_STATUS_COLORS[processSheetLog?.manufacturingStatus ?? 'PENDING']}>
              {(processSheetLog?.manufacturingStatus ?? 'PENDING').replace(/_/g, ' ')}
            </Tag>
          </Typography.Text>
          <Typography.Title level={5}>Process Sheet</Typography.Title>
          {processSheetNeedsRawMaterial && (
            <Card size="small">
              <Space direction="vertical" style={{ width: '100%' }}>
                <Alert
                  type="info"
                  showIcon
                  message={`Select raw material to consume ${formatKg(processSheetLog?.totalWeightConsumed)} when phase 1 starts.`}
                />
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select raw material & size"
                  value={processRawMaterialId}
                  onChange={setProcessRawMaterialId}
                  loading={rawMaterialsQuery.isLoading}
                  options={(rawMaterialsQuery.data?.data ?? []).map((item) => {
                    const hasEnoughStock = Number(item.availableQuantity) >= Number(processSheetLog?.totalWeightConsumed ?? 0);
                    return {
                      value: item.id,
                      label: `${getRawMaterialLabel(item.name, item.rawMaterialSize)} - ${formatKg(item.availableQuantity)} available`,
                      disabled: !hasEnoughStock
                    };
                  })}
                />
                {selectedProcessRawMaterial && (
                  <Typography.Text type="secondary">
                    Selected: {getRawMaterialLabel(selectedProcessRawMaterial.name, selectedProcessRawMaterial.rawMaterialSize)}
                  </Typography.Text>
                )}
                {processRawMaterialHasStockViolation && (
                  <Alert
                    type="warning"
                    showIcon
                    message={`Available stock is less than required weight (${formatKg(processSheetLog?.totalWeightConsumed)}).`}
                  />
                )}
              </Space>
            </Card>
          )}
          <Table<ProcessStepRow>
            rowKey="rowKey"
            dataSource={processRows}
            columns={[
              { title: 'Phase', dataIndex: 'label' },
              {
                title: 'Status',
                render: (_, record: ManufacturingProcessStep) => (
                  <Tag color={PROCESS_STATUS_COLORS[record.status]}>{record.status.replace(/_/g, ' ')}</Tag>
                )
              },
              { title: 'Started', render: (_, record: ManufacturingProcessStep) => formatDate(record.startedAt) },
              { title: 'Completed', render: (_, record: ManufacturingProcessStep) => formatDate(record.completedAt) },
              {
                title: 'Update',
                render: (_, record) => {
                  const previousStepsCompleted = processRows
                    .slice(0, record.rowIndex)
                    .every((step) => step.status === 'COMPLETED');
                  const canStart =
                    record.status === 'PENDING' &&
                    previousStepsCompleted &&
                    !hasInProgressStep &&
                    (!processSheetNeedsRawMaterial || Boolean(processRawMaterialId)) &&
                    !processRawMaterialHasStockViolation;
                  const canComplete = record.status === 'IN_PROGRESS';
                  const isWaitingForRawMaterial =
                    processSheetNeedsRawMaterial && record.rowIndex === 0 && record.status === 'PENDING';

                  if (record.status === 'COMPLETED') {
                    return <Button disabled>Done</Button>;
                  }

                  if (canComplete) {
                    return (
                      <Button
                        type="primary"
                        loading={updateProcessMutation.isPending}
                        onClick={() => handleProcessStepStatusChange(record.phase, 'COMPLETED')}
                      >
                        Complete
                      </Button>
                    );
                  }

                  return (
                    <Button
                      disabled={!canStart || updateProcessMutation.isPending}
                      onClick={() => handleProcessStepStatusChange(record.phase, 'IN_PROGRESS')}
                    >
                      {canStart ? 'Start' : isWaitingForRawMaterial ? 'Select Raw Material' : 'Locked'}
                    </Button>
                  );
                }
              }
            ]}
            pagination={false}
            locale={tableLocale('No process sheet found.')}
          />
          {processSheetLog?.isReadyForReceipt && processSheetLog.linkedOrderId && (
            <Button
              type="primary"
              onClick={() => {
                setProcessSheetLog(null);
                setReceiptOrderId(processSheetLog.linkedOrderId ?? null);
                setReceiptSheetItems(processSheetLog.manufacturingItems);
                setIsReceiptDrawerOpen(true);
              }}
            >
              Generate Receipt
            </Button>
          )}
        </Space>
      </Modal>
      <ReceiptDrawer
        isOpen={isReceiptDrawerOpen}
        preselectedPurchaseOrderId={receiptOrderId}
        processSheetItems={receiptSheetItems}
        onClose={handleReceiptDrawerClose}
      />
    </>
  );
}
