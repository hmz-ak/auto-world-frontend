import { DeleteOutlined, EditOutlined, PlusOutlined, PrinterOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Form, Input, InputNumber, Modal, Popconfirm, Space, Table, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useCallback, useEffect, useMemo, useState } from 'react';
import PageHeader from '../../../shared/components/PageHeader';
import { useQueryErrorNotifications } from '../../../shared/hooks/useQueryErrorNotifications';
import type { ReceiptItem, ReceiptListItem, ReceiptPrint } from '../../../shared/types/domain';
import { notifyApiError } from '../../../shared/utils/apiErrors';
import { formatCurrency } from '../../../shared/utils/formatters';
import { tableLocale } from '../../../shared/utils/tableLocale';
import ReceiptDrawer from '../components/ReceiptDrawer';
import { deleteReceipt, getReceipt, getReceiptPrint, listReceipts, updateReceipt } from '../services/receiptsService';

interface ReceiptEditValues {
  issueDate: string;
  taxAmount: number;
  carRegistrationNumber?: string;
  notes?: string;
}

function formatReceiptCurrency(value: number | string | null | undefined): string {
  return `Rs ${Number(value ?? 0).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;
}

export default function ReceiptsPage() {
  const [editForm] = Form.useForm<ReceiptEditValues>();
  const { message, notification } = App.useApp();
  const queryClient = useQueryClient();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingReceiptId, setEditingReceiptId] = useState<number | null>(null);
  const [printData, setPrintData] = useState<ReceiptPrint | null>(null);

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
        carRegistrationNumber: values.carRegistrationNumber,
        notes: values.notes
      }),
    onSuccess: async () => {
      message.success('Receipt updated');
      setEditingReceiptId(null);
      editForm.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['receipts'] });
      await queryClient.invalidateQueries({ queryKey: ['revenue'] });
      await queryClient.invalidateQueries({ queryKey: ['revenue-summary'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });
  const deleteMutation = useMutation({
    mutationFn: deleteReceipt,
    onSuccess: async () => {
      message.success('Receipt deleted.');
      await queryClient.invalidateQueries({ queryKey: ['receipts'] });
      await queryClient.invalidateQueries({ queryKey: ['revenue'] });
      await queryClient.invalidateQueries({ queryKey: ['revenue-summary'] });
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
      carRegistrationNumber: receiptDetailQuery.data.carRegistrationNumber ?? undefined,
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
    await queryClient.invalidateQueries({ queryKey: ['revenue'] });
    await queryClient.invalidateQueries({ queryKey: ['revenue-summary'] });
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
              title={`Delete receipt ${record.receiptNumber}? Receipts linked to revenue must have the revenue entry removed first.`}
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

  const printedItems = printData?.items ?? [];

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
          <Form.Item name="carRegistrationNumber" label="Car Registration No.">
            <Input placeholder="LES-7986" />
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
        width="auto"
        centered
        footer={
          <Button className="no-print" onClick={() => window.print()}>
            Print
          </Button>
        }
      >
        <section className="receipt-sheet">
          <header className="receipt-letterhead">
            <h1>AUTO WORLD</h1>
            <div className="receipt-rule" />
            <p>Manufacture of Automotive Components-Agricultural Parts.</p>
            <p>Specialist in Spring Leaf Assy, Heat Treatment And General order Supplier.</p>
            <div className="receipt-address-box">
              Auto World Opp. Javaid Park, 1km Kala Khatai Road, Shahdara Lahore.
              {' Mob: 03334292983'}
            </div>
            <h2>Digital Delivery Challan</h2>
          </header>

          <div className="receipt-meta">
            <div className="receipt-field receipt-field-short">
              <span>No.</span>
              <strong>{printData?.receiptNumber ?? '-'}</strong>
            </div>
            <div className="receipt-field receipt-field-short">
              <span>Date</span>
              <strong>{printData?.issueDate ?? '-'}</strong>
            </div>
            <div className="receipt-field receipt-field-wide">
              <span>M/S</span>
              <strong>{printData?.client?.name ?? printData?.clientName ?? '-'}</strong>
            </div>
            <div className="receipt-field receipt-field-wide">
              <span>Address</span>
              <strong>{printData?.client?.address ?? '-'}</strong>
            </div>
            <div className="receipt-field receipt-field-wide">
              <span>Purchase Order No.</span>
              <strong>{printData?.purchaseOrderNumber ?? '-'}</strong>
            </div>
            <div className="receipt-field receipt-field-wide">
              <span>Car Registration No.</span>
              <strong>{printData?.carRegistrationNumber ?? '-'}</strong>
            </div>
          </div>

          <table className="receipt-items-table">
            <thead>
              <tr>
                <th className="receipt-serial-cell">S.No.</th>
                <th>Particulars</th>
                <th>Quantity</th>
                <th>Price</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {printedItems.map((item: ReceiptItem, index: number) => (
                <tr key={`${item.description}-${index}`}>
                  <td className="receipt-serial-cell">{index + 1}</td>
                  <td>{item.description}</td>
                  <td>{Number(item.quantity).toLocaleString('en-PK')}</td>
                  <td>{formatReceiptCurrency(item.unitPrice)}</td>
                  <td>{formatReceiptCurrency(item.totalPrice ?? Number(item.quantity) * Number(item.unitPrice))}</td>
                </tr>
              ))}
              {Array.from({ length: Math.max(0, 10 - printedItems.length) }).map((_, index) => (
                <tr className="receipt-empty-row" key={`empty-${index}`}>
                  <td className="receipt-serial-cell" />
                  <td />
                  <td />
                  <td />
                  <td />
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4}>Total</td>
                <td>{formatReceiptCurrency(printData?.totalAmount)}</td>
              </tr>
            </tfoot>
          </table>

          <footer className="receipt-signatures">
            <div>
              <span>Received the above goods in good condition.</span>
              <strong>Customer's Signature</strong>
            </div>
            <div>
              <strong>Signature</strong>
            </div>
          </footer>
        </section>
      </Modal>
    </>
  );
}
