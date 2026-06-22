import { DeleteOutlined, EditOutlined, PlusOutlined, PrinterOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Form, Input, InputNumber, Modal, Popconfirm, Space, Table, Tooltip, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useCallback, useEffect, useMemo, useState } from 'react';
import PageHeader from '../../../shared/components/PageHeader';
import { useQueryErrorNotifications } from '../../../shared/hooks/useQueryErrorNotifications';
import type { ReceiptListItem } from '../../../shared/types/domain';
import { notifyApiError } from '../../../shared/utils/apiErrors';
import { formatCurrency } from '../../../shared/utils/formatters';
import { tableLocale } from '../../../shared/utils/tableLocale';
import ReceiptDrawer from '../components/ReceiptDrawer';
import { deleteReceipt, getReceipt, getReceiptPrint, listReceipts, updateReceipt } from '../services/receiptsService';

interface ReceiptEditValues {
  issueDate: string;
  taxAmount: number;
  notes?: string;
}

export default function ReceiptsPage() {
  const [editForm] = Form.useForm<ReceiptEditValues>();
  const { message, notification } = App.useApp();
  const queryClient = useQueryClient();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingReceiptId, setEditingReceiptId] = useState<number | null>(null);
  const [printData, setPrintData] = useState<Record<string, unknown> | null>(null);

  const receiptsQuery = useQuery({ queryKey: ['receipts'], queryFn: () => listReceipts() });
  const receiptDetailQuery = useQuery({
    queryKey: ['receipt-detail', editingReceiptId],
    queryFn: () => getReceipt(editingReceiptId as number),
    enabled: Boolean(editingReceiptId)
  });
  useQueryErrorNotifications(notification, [receiptsQuery, receiptDetailQuery]);

  const updateMutation = useMutation({
    mutationFn: (values: ReceiptEditValues) =>
      updateReceipt(editingReceiptId as number, {
        issueDate: values.issueDate,
        taxAmount: values.taxAmount,
        notes: values.notes
      }),
    onSuccess: async () => {
      message.success('Receipt updated');
      setEditingReceiptId(null);
      editForm.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['receipts'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });
  const deleteMutation = useMutation({
    mutationFn: deleteReceipt,
    onSuccess: async () => {
      message.success('Receipt deleted.');
      await queryClient.invalidateQueries({ queryKey: ['receipts'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });
  const printMutation = useMutation({
    mutationFn: getReceiptPrint,
    onSuccess: setPrintData,
    onError: (error) => notifyApiError(notification, error)
  });

  useEffect(() => {
    if (!receiptDetailQuery.data) {
      return;
    }

    editForm.setFieldsValue({
      issueDate: receiptDetailQuery.data.issueDate,
      taxAmount: Number(receiptDetailQuery.data.taxAmount ?? 0),
      notes: receiptDetailQuery.data.notes ?? undefined
    });
  }, [editForm, receiptDetailQuery.data]);

  const handleEdit = useCallback((record: ReceiptListItem) => {
    setEditingReceiptId(record.id);
  }, []);

  const handleEditCancel = useCallback(() => {
    setEditingReceiptId(null);
    editForm.resetFields();
  }, [editForm]);

  const handleReceiptCreated = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['receipts'] });
  }, [queryClient]);

  const columns = useMemo<ColumnsType<ReceiptListItem>>(
    () => [
      { title: 'Receipt #', dataIndex: 'receiptNumber' },
      { title: 'Client', dataIndex: 'clientName' },
      { title: 'Issue Date', dataIndex: 'issueDate' },
      { title: 'Total', render: (_, record) => formatCurrency(record.totalAmount) },
      { title: 'Linked PO', render: (_, record) => record.purchaseOrderNumber ?? '-' },
      {
        title: 'Actions',
        render: (_, record) => (
          <Space>
            <Button aria-label="Edit receipt" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
            <Tooltip title="Print Receipt">
              <Button
                aria-label="Print receipt"
                icon={<PrinterOutlined />}
                loading={printMutation.isPending}
                onClick={() => printMutation.mutate(record.id)}
              />
            </Tooltip>
            <Popconfirm
              title={`Delete receipt ${record.receiptNumber}? This will not delete the linked revenue entry if one exists.`}
              onConfirm={() => deleteMutation.mutate(record.id)}
              okText="Yes, delete"
              cancelText="Cancel"
              okButtonProps={{ danger: true }}
            >
              <Button aria-label="Delete receipt" danger icon={<DeleteOutlined />} loading={deleteMutation.isPending} />
            </Popconfirm>
          </Space>
        )
      }
    ],
    [handleEdit, queryClient]
  );

  const printedClient = printData?.client as { name?: string } | undefined;

  return (
    <>
      <PageHeader
        title="Receipts"
        actions={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsDrawerOpen(true)}>
            New Receipt
          </Button>
        }
      />

      <Table
        rowKey="id"
        columns={columns}
        dataSource={receiptsQuery.data?.data ?? []}
        loading={receiptsQuery.isLoading}
        locale={tableLocale('No receipts found.')}
      />

      <ReceiptDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onCreated={handleReceiptCreated}
      />

      <Modal
        title="Edit Receipt"
        open={Boolean(editingReceiptId)}
        onCancel={handleEditCancel}
        onOk={() => editForm.submit()}
        confirmLoading={updateMutation.isPending || receiptDetailQuery.isLoading}
        okText="Save"
      >
        <Form form={editForm} layout="vertical" onFinish={(values) => updateMutation.mutate(values)}>
          <Form.Item name="issueDate" label="Issue Date" rules={[{ required: true }]}>
            <Input type="date" />
          </Form.Item>
          <Form.Item name="taxAmount" label="Tax Amount" rules={[{ required: true }]}>
            <InputNumber min={0} precision={2} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        className="print-modal"
        title="Receipt Print View"
        open={Boolean(printData)}
        onCancel={() => setPrintData(null)}
        footer={
          <Button className="no-print" onClick={() => window.print()}>
            Print
          </Button>
        }
      >
        <Typography.Title level={3}>Auto World</Typography.Title>
        <Typography.Paragraph>Lahore, Pakistan</Typography.Paragraph>
        <Typography.Paragraph>Receipt #: {String(printData?.receiptNumber ?? '')}</Typography.Paragraph>
        <Typography.Paragraph>Client: {printedClient?.name ?? '-'}</Typography.Paragraph>
        <Typography.Paragraph>Total: {formatCurrency(printData?.totalAmount as number)}</Typography.Paragraph>
      </Modal>
    </>
  );
}
