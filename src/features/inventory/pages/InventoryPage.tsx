import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { App, Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Row, Select, Skeleton, Space, Table } from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import PageHeader from '../../../shared/components/PageHeader';
import StatusTag from '../../../shared/components/StatusTag';
import {
  INVENTORY_CATEGORIES,
  INVENTORY_STATUSES,
  INVENTORY_UNITS,
  RAW_MATERIAL_SIZE_LABELS,
  RAW_MATERIAL_SIZES
} from '../../../shared/constants/appConstants';
import { useQueryErrorNotifications } from '../../../shared/hooks/useQueryErrorNotifications';
import { InventoryItem } from '../../../shared/types/domain';
import { notifyApiError } from '../../../shared/utils/apiErrors';
import { formatCurrency } from '../../../shared/utils/formatters';
import { tableLocale } from '../../../shared/utils/tableLocale';
import {
  createInventoryItem,
  deleteInventoryItem,
  getInventorySummary,
  listInventory,
  updateInventoryItem
} from '../services/inventoryService';

interface InventoryFormValues {
  name: string;
  category: string;
  unit: string;
  rawMaterialSize?: string;
  totalQuantity: number;
  availableQuantity?: number;
  purchasePricePerUnit: number;
  notes?: string;
}

export default function InventoryPage() {
  const [form] = Form.useForm<InventoryFormValues>();
  const { message, notification } = App.useApp();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<string | undefined>();
  const [category, setCategory] = useState<string | undefined>();
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const watchedCategory = Form.useWatch('category', form);
  const query = useQuery({ queryKey: ['inventory', status, category], queryFn: () => listInventory({ status, category }) });
  const summaryQuery = useQuery({ queryKey: ['inventory-summary'], queryFn: getInventorySummary });
  useQueryErrorNotifications(notification, [query, summaryQuery]);
  const saveMutation = useMutation({
    mutationFn: (values: InventoryFormValues) => {
      const normalizedValues = {
        ...values,
        rawMaterialSize: values.category === 'RAW_MATERIAL' ? values.rawMaterialSize : undefined
      };
      return editingItem ? updateInventoryItem(editingItem.id, normalizedValues) : createInventoryItem(normalizedValues);
    },
    onSuccess: async () => {
      message.success('Inventory item saved.');
      setIsModalOpen(false);
      setEditingItem(null);
      form.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['inventory'] });
      await queryClient.invalidateQueries({ queryKey: ['inventory-summary'] });
      if (!editingItem) {
        await queryClient.invalidateQueries({ queryKey: ['expenses'] });
        await queryClient.invalidateQueries({ queryKey: ['expenses-summary'] });
      }
    },
    onError: (error) => notifyApiError(notification, error)
  });
  const deleteMutation = useMutation({
    mutationFn: deleteInventoryItem,
    onSuccess: async () => {
      message.success('Item deleted.');
      await queryClient.invalidateQueries({ queryKey: ['inventory'] });
      await queryClient.invalidateQueries({ queryKey: ['inventory-summary'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });

  const columns = useMemo<ColumnsType<InventoryItem>>(
    () => [
      { title: 'Name', dataIndex: 'name' },
      { title: 'Category', dataIndex: 'category' },
      { title: 'Size', render: (_, record) => record.rawMaterialSize ? RAW_MATERIAL_SIZE_LABELS[record.rawMaterialSize] ?? record.rawMaterialSize : '-' },
      { title: 'Unit', dataIndex: 'unit' },
      { title: 'Total Qty', dataIndex: 'totalQuantity' },
      { title: 'Available Qty', dataIndex: 'availableQuantity' },
      { title: 'Consumed Qty', dataIndex: 'consumedQuantity' },
      { title: 'Price/Unit', render: (_, record) => formatCurrency(record.purchasePricePerUnit) },
      { title: 'Total Value', render: (_, record) => formatCurrency(record.totalValue ?? Number(record.availableQuantity) * Number(record.purchasePricePerUnit)) },
      { title: 'Status', render: (_, record) => <StatusTag value={record.status} mode="badge" /> },
      {
        title: 'Actions',
        render: (_, record) => (
          <Space>
            <Button aria-label="Edit inventory item" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
            <Popconfirm
              title={`Delete ${record.name}? This cannot be undone if inventory has been consumed.`}
              onConfirm={() => deleteMutation.mutate(record.id)}
              okText="Yes, delete"
              cancelText="Cancel"
              okButtonProps={{ danger: true }}
            >
              <Button aria-label="Delete inventory item" danger icon={<DeleteOutlined />} loading={deleteMutation.isPending} />
            </Popconfirm>
          </Space>
        )
      }
    ],
    [deleteMutation]
  );

  const handleAdd = () => {
    setEditingItem(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const handleEdit = (item: InventoryItem) => {
    setEditingItem(item);
    form.setFieldsValue({
      name: item.name,
      category: item.category,
      unit: item.unit,
      rawMaterialSize: item.rawMaterialSize ?? undefined,
      totalQuantity: Number(item.totalQuantity),
      availableQuantity: Number(item.availableQuantity),
      purchasePricePerUnit: Number(item.purchasePricePerUnit),
      notes: item.notes ?? undefined
    });
    setIsModalOpen(true);
  };

  return (
    <>
      <PageHeader title="Inventory" actions={<Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>Add Item</Button>} />
      <Row gutter={[16, 16]} className="summary-grid">
        <Card>Total Items: {summaryQuery.isLoading ? <Skeleton.Input active size="small" /> : summaryQuery.data?.totalItems ?? 0}</Card>
        <Card>Total Value: {summaryQuery.isLoading ? <Skeleton.Input active size="small" /> : formatCurrency(summaryQuery.data?.totalInventoryValue)}</Card>
        <Card>Low Stock: {summaryQuery.isLoading ? <Skeleton.Input active size="small" /> : summaryQuery.data?.lowStockCount ?? 0}</Card>
        <Card>Out of Stock: {summaryQuery.isLoading ? <Skeleton.Input active size="small" /> : summaryQuery.data?.outOfStockCount ?? 0}</Card>
      </Row>
      <Space className="filter-row">
        <Select allowClear placeholder="Status" style={{ width: 180 }} options={INVENTORY_STATUSES.map((value) => ({ value, label: value }))} onChange={setStatus} />
        <Select allowClear placeholder="Category" style={{ width: 180 }} options={INVENTORY_CATEGORIES.map((value) => ({ value, label: value }))} onChange={setCategory} />
      </Space>
      <Table
        rowKey="id"
        columns={columns}
        dataSource={query.data?.data ?? []}
        loading={query.isLoading}
        pagination={{ total: query.data?.meta.total }}
        locale={tableLocale('No inventory items found. Add your first item to get started.')}
      />
      <Modal title={editingItem ? 'Edit Item' : 'Add Item'} open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()} confirmLoading={saveMutation.isPending}>
        <Form form={form} layout="vertical" onFinish={(values) => saveMutation.mutate(values)}>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="category" label="Category" rules={[{ required: true }]}>
            <Select
              options={INVENTORY_CATEGORIES.map((value) => ({ value, label: value }))}
              onChange={(value) => {
                if (value !== 'RAW_MATERIAL') {
                  form.setFieldValue('rawMaterialSize', undefined);
                }
              }}
            />
          </Form.Item>
          {watchedCategory === 'RAW_MATERIAL' && (
            <Form.Item name="rawMaterialSize" label="Raw Material Size" rules={[{ required: true }]}>
              <Select options={RAW_MATERIAL_SIZES.map((value) => ({ value, label: RAW_MATERIAL_SIZE_LABELS[value] }))} />
            </Form.Item>
          )}
          <Form.Item name="unit" label="Unit" rules={[{ required: true }]}><Select options={INVENTORY_UNITS.map((value) => ({ value, label: value }))} /></Form.Item>
          <Form.Item name="totalQuantity" label="Total Quantity" rules={[{ required: true }]}><InputNumber min={0} precision={2} style={{ width: '100%' }} /></Form.Item>
          {editingItem && (
            <Form.Item name="availableQuantity" label="Available Quantity" rules={[{ required: true }]}>
              <InputNumber min={0} precision={2} style={{ width: '100%' }} />
            </Form.Item>
          )}
          <Form.Item name="purchasePricePerUnit" label="Purchase Price Per Unit" rules={[{ required: true }]}><InputNumber min={0} precision={2} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="notes" label="Notes"><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}
