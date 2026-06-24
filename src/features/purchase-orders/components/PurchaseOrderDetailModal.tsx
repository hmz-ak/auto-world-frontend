import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Descriptions, Flex, Modal, Select, Space, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useMemo, useState } from 'react';
import StatusTag from '../../../shared/components/StatusTag';
import { ORDER_STATUSES } from '../../../shared/constants/appConstants';
import { useQueryErrorNotifications } from '../../../shared/hooks/useQueryErrorNotifications';
import type { Client, PurchaseOrderItem } from '../../../shared/types/domain';
import { notifyApiError } from '../../../shared/utils/apiErrors';
import { formatCurrency, formatDate } from '../../../shared/utils/formatters';
import { tableLocale } from '../../../shared/utils/tableLocale';
import { getPurchaseOrder, updatePurchaseOrderStatus } from '../services/purchaseOrdersService';

interface PurchaseOrderDetailModalProps {
  isOpen: boolean;
  orderId: number | null;
  onClose: () => void;
  onGenerateReceipt: (orderId: number) => void;
}

const TERMINAL_STATUSES = new Set(['COMPLETED', 'CANCELLED']);

function renderClientDetails(client: Client | undefined) {
  if (!client) {
    return null;
  }

  return (
    <Descriptions size="small" column={1}>
      <Descriptions.Item label="Name">{client.name}</Descriptions.Item>
      <Descriptions.Item label="Contact Person">{client.contactPerson ?? '-'}</Descriptions.Item>
      <Descriptions.Item label="Phone">{client.phone ?? '-'}</Descriptions.Item>
      <Descriptions.Item label="Address">{client.address ?? '-'}</Descriptions.Item>
    </Descriptions>
  );
}

export default function PurchaseOrderDetailModal({
  isOpen,
  orderId,
  onClose,
  onGenerateReceipt
}: PurchaseOrderDetailModalProps) {
  const { message, notification } = App.useApp();
  const queryClient = useQueryClient();
  const [draftStatus, setDraftStatus] = useState<string>();
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);

  const orderQuery = useQuery({
    queryKey: ['purchase-order-detail', orderId],
    queryFn: () => getPurchaseOrder(orderId as number),
    enabled: isOpen && Boolean(orderId)
  });
  const order = orderQuery.data;
  const isStatusLocked = Boolean(order?.status && TERMINAL_STATUSES.has(order.status));
  useQueryErrorNotifications(notification, [orderQuery]);

  const statusMutation = useMutation({
    mutationFn: (status: string) => updatePurchaseOrderStatus(orderId as number, status),
    onSuccess: async (_order, status) => {
      message.success(`Order status updated to ${status}.`);
      await queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      await queryClient.invalidateQueries({ queryKey: ['purchase-order-detail', orderId] });
    },
    onError: (error) => notifyApiError(notification, error)
  });

  useEffect(() => {
    setDraftStatus(order?.status);
  }, [order?.status]);

  const columns = useMemo<ColumnsType<PurchaseOrderItem>>(
    () => [
      { title: '#', render: (_value, _record, index) => index + 1 },
      { title: 'Product Name', dataIndex: 'productName' },
      { title: 'Quantity', render: (_, record) => Number(record.quantity) },
      { title: 'Unit Price (PKR)', render: (_, record) => formatCurrency(record.unitPrice) },
      { title: 'Total (PKR)', render: (_, record) => formatCurrency(record.totalPrice) }
    ],
    []
  );
  const canGenerateReceipt = order?.status === 'COMPLETED';

  return (
    <>
      <Modal
        width={720}
        title={null}
        open={isOpen}
        onCancel={onClose}
        loading={orderQuery.isLoading}
        footer={
          <Flex justify="space-between" style={{ width: '100%' }}>
            <Button onClick={onClose}>Close</Button>
            <Button type="primary" disabled={!order || !canGenerateReceipt} onClick={() => order && onGenerateReceipt(order.id)}>
              Generate Receipt from this Order
            </Button>
          </Flex>
        }
      >
        {order && (
          <Space direction="vertical" size="large" style={{ width: '100%' }}>
            <Space direction="vertical" size="small" style={{ width: '100%' }}>
              <Flex align="center" justify="space-between" gap={12}>
                <Typography.Title level={3} style={{ margin: 0 }}>
                  {order.orderNumber}
                </Typography.Title>
                <StatusTag value={order.status} />
              </Flex>
              <Typography.Link onClick={() => setIsClientModalOpen(true)}>{order.client.name}</Typography.Link>
              <Typography.Text>
                Order Date: {formatDate(order.orderDate)} | Delivery Date: {formatDate(order.deliveryDate)}
              </Typography.Text>
              {order.notes && <Typography.Paragraph>{order.notes}</Typography.Paragraph>}
            </Space>

            <Table
              rowKey={(record) => record.id ?? `${record.productName}-${record.quantity}-${record.unitPrice}`}
              pagination={false}
              columns={columns}
              dataSource={order.items ?? []}
              locale={tableLocale('No line items found.')}
              summary={() => (
                <Table.Summary.Row>
                  <Table.Summary.Cell index={0} colSpan={4} align="right">
                    <Typography.Text strong>Grand Total</Typography.Text>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={1}>
                    <Typography.Text strong>{formatCurrency(order.totalAmount)}</Typography.Text>
                  </Table.Summary.Cell>
                </Table.Summary.Row>
              )}
            />

            <Space align="center" wrap>
              <Typography.Text>Update Status</Typography.Text>
              <Select
                value={draftStatus}
                disabled={isStatusLocked}
                style={{ width: 190 }}
                options={ORDER_STATUSES.map((status) => ({
                  value: status,
                  label: <StatusTag value={status} />
                }))}
                onChange={setDraftStatus}
              />
              <Button
                type="primary"
                disabled={isStatusLocked || !draftStatus || draftStatus === order.status}
                loading={statusMutation.isPending}
                onClick={() => draftStatus && statusMutation.mutate(draftStatus)}
              >
                Update
              </Button>
            </Space>
          </Space>
        )}
      </Modal>

      <Modal
        title="Client"
        open={isClientModalOpen}
        onCancel={() => setIsClientModalOpen(false)}
        footer={<Button onClick={() => setIsClientModalOpen(false)}>Close</Button>}
      >
        {renderClientDetails(order?.client)}
      </Modal>
    </>
  );
}
