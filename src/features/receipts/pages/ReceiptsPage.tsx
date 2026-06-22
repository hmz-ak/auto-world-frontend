import { DeleteOutlined, PlusOutlined, PrinterOutlined } from '@ant-design/icons';
import { App, Button, Drawer, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Typography } from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import PageHeader from '../../../shared/components/PageHeader';
import { Receipt } from '../../../shared/types/domain';
import { formatCurrency } from '../../../shared/utils/formatters';
import { listClients } from '../../clients/services/clientsService';
import { createReceipt, deleteReceipt, getReceiptPrint, listReceipts } from '../services/receiptsService';

export default function ReceiptsPage() {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [printData, setPrintData] = useState<Record<string, unknown> | null>(null);
  const receiptsQuery = useQuery({ queryKey: ['receipts'], queryFn: () => listReceipts() });
  const clientsQuery = useQuery({ queryKey: ['clients'], queryFn: () => listClients({ isActive: true, limit: 100 }) });
  const createMutation = useMutation({
    mutationFn: createReceipt,
    onSuccess: async () => {
      message.success('Receipt created');
      setIsDrawerOpen(false);
      form.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['receipts'] });
    }
  });
  const columns = useMemo<ColumnsType<Receipt>>(
    () => [
      { title: 'Receipt #', dataIndex: 'receiptNumber' },
      { title: 'Client', render: (_, record) => record.client?.name },
      { title: 'Issue Date', dataIndex: 'issueDate' },
      { title: 'Total', render: (_, record) => formatCurrency(record.totalAmount) },
      { title: 'Linked PO', render: (_, record) => record.purchaseOrder?.orderNumber ?? '-' },
      {
        title: 'Actions',
        render: (_, record) => (
          <Space>
            <Button aria-label="Print receipt" icon={<PrinterOutlined />} onClick={() => getReceiptPrint(record.id).then(setPrintData)} />
            <Popconfirm title="Delete receipt?" onConfirm={() => deleteReceipt(record.id).then(() => queryClient.invalidateQueries({ queryKey: ['receipts'] }))}>
              <Button aria-label="Delete receipt" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          </Space>
        )
      }
    ],
    [queryClient]
  );

  return (
    <>
      <PageHeader title="Receipts" actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => setIsDrawerOpen(true)}>New Receipt</Button>} />
      <Table rowKey="id" columns={columns} dataSource={receiptsQuery.data?.data ?? []} loading={receiptsQuery.isLoading} />
      <Drawer title="New Receipt" open={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} width={760} extra={<Button type="primary" onClick={() => form.submit()}>Create Receipt</Button>}>
        <Form form={form} layout="vertical" initialValues={{ taxAmount: 0, lineItems: [{}] }} onFinish={(values) => createMutation.mutate(values)}>
          <Form.Item name="clientId" label="Client" rules={[{ required: true }]}><Select options={(clientsQuery.data?.data ?? []).map((client) => ({ value: client.id, label: client.name }))} /></Form.Item>
          <Form.Item name="issueDate" label="Issue Date" rules={[{ required: true }]}><Input type="date" /></Form.Item>
          <Form.Item name="taxAmount" label="Tax"><InputNumber min={0} precision={2} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="notes" label="Notes"><Input.TextArea rows={2} /></Form.Item>
          <Form.List name="lineItems">
            {(fields, { add, remove }) => (
              <Space direction="vertical" style={{ width: '100%' }}>
                {fields.map((field) => (
                  <Space key={field.key} align="baseline">
                    <Form.Item {...field} name={[field.name, 'description']} rules={[{ required: true }]}><Input placeholder="Description" /></Form.Item>
                    <Form.Item {...field} name={[field.name, 'quantity']} rules={[{ required: true }]}><InputNumber min={0.01} precision={2} placeholder="Qty" /></Form.Item>
                    <Form.Item {...field} name={[field.name, 'unitPrice']} rules={[{ required: true }]}><InputNumber min={0} precision={2} placeholder="Unit Price" /></Form.Item>
                    <Button aria-label="Remove receipt item" icon={<DeleteOutlined />} onClick={() => remove(field.name)} />
                  </Space>
                ))}
                <Button onClick={() => add()} icon={<PlusOutlined />}>Add Item</Button>
              </Space>
            )}
          </Form.List>
        </Form>
      </Drawer>
      <Modal className="print-modal" title="Receipt Print View" open={Boolean(printData)} onCancel={() => setPrintData(null)} footer={<Button className="no-print" onClick={() => window.print()}>Print</Button>}>
        <Typography.Title level={3}>Auto World - Kamani Manufacturer, Lahore, Pakistan</Typography.Title>
        <Typography.Paragraph>Receipt #: {String(printData?.receiptNumber ?? '')}</Typography.Paragraph>
        <Typography.Paragraph>Client: {String(printData?.clientName ?? '')}</Typography.Paragraph>
        <Typography.Paragraph>Total: {formatCurrency(printData?.totalAmount as number)}</Typography.Paragraph>
      </Modal>
    </>
  );
}
