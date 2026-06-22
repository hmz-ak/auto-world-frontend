import { EditOutlined, PlusOutlined, PoweroffOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  App,
  Button,
  Form,
  Input,
  Modal,
  Popconfirm,
  Space,
  Switch,
  Table,
  Tag,
  Tooltip,
  Typography
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import { useCallback, useMemo, useState } from 'react';
import PageHeader from '../../../shared/components/PageHeader';
import { DEFAULT_PAGE_SIZE } from '../../../shared/constants/appConstants';
import { useQueryErrorNotifications } from '../../../shared/hooks/useQueryErrorNotifications';
import type { Client } from '../../../shared/types/domain';
import { notifyApiError } from '../../../shared/utils/apiErrors';
import { tableLocale } from '../../../shared/utils/tableLocale';
import { createClient, listClients, setClientActive, updateClient } from '../services/clientsService';

interface ClientFormValues {
  name: string;
  contactPerson?: string;
  phone?: string;
  address?: string;
}

function formatOptionalText(value: string | null | undefined): string {
  return value?.trim() ? value : '-';
}

function formatAddress(value: string | null | undefined): string {
  if (!value) {
    return '-';
  }

  return value.length > 40 ? `${value.slice(0, 40)}...` : value;
}

export default function ClientsPage() {
  const [form] = Form.useForm<ClientFormValues>();
  const { message, notification } = App.useApp();
  const queryClient = useQueryClient();
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isShowingInactive, setIsShowingInactive] = useState(false);
  const [page, setPage] = useState(1);

  const clientsQuery = useQuery({
    queryKey: ['clients-page', page, isShowingInactive],
    queryFn: () =>
      listClients({
        page,
        limit: DEFAULT_PAGE_SIZE,
        ...(isShowingInactive ? {} : { isActive: true })
      })
  });
  useQueryErrorNotifications(notification, [clientsQuery]);

  const saveMutation = useMutation({
    mutationFn: (values: ClientFormValues) =>
      editingClient ? updateClient(editingClient.id, values) : createClient(values),
    onSuccess: async () => {
      message.success('Client saved.');
      setIsModalOpen(false);
      setEditingClient(null);
      form.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['clients-page'] });
      await queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });

  const activeMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => setClientActive(id, isActive),
    onSuccess: async (_client, variables) => {
      const client = clientsQuery.data?.data.find((item) => item.id === variables.id);
      message.success(`${client?.name ?? 'Client'} ${variables.isActive ? 'activated' : 'deactivated'}.`);
      await queryClient.invalidateQueries({ queryKey: ['clients-page'] });
      await queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });

  const handleAdd = useCallback(() => {
    setEditingClient(null);
    form.resetFields();
    setIsModalOpen(true);
  }, [form]);

  const handleEdit = useCallback(
    (client: Client) => {
      setEditingClient(client);
      form.setFieldsValue({
        name: client.name,
        contactPerson: client.contactPerson ?? undefined,
        phone: client.phone ?? undefined,
        address: client.address ?? undefined
      });
      setIsModalOpen(true);
    },
    [form]
  );

  const handleModalCancel = useCallback(() => {
    setIsModalOpen(false);
    setEditingClient(null);
    form.resetFields();
  }, [form]);

  const handleTableChange = useCallback((pagination: TablePaginationConfig) => {
    setPage(pagination.current ?? 1);
  }, []);

  const handleInactiveToggle = useCallback((checked: boolean) => {
    setIsShowingInactive(checked);
    setPage(1);
  }, []);

  const columns = useMemo<ColumnsType<Client>>(
    () => [
      {
        title: 'Name',
        dataIndex: 'name',
        render: (value: string) => <Typography.Text strong>{value}</Typography.Text>
      },
      {
        title: 'Contact Person',
        dataIndex: 'contactPerson',
        render: (value: string | null) => formatOptionalText(value)
      },
      {
        title: 'Phone',
        dataIndex: 'phone',
        render: (value: string | null) => formatOptionalText(value)
      },
      {
        title: 'Address',
        dataIndex: 'address',
        render: (value: string | null) =>
          value ? (
            <Tooltip title={value}>
              <Typography.Text>{formatAddress(value)}</Typography.Text>
            </Tooltip>
          ) : (
            '-'
          )
      },
      {
        title: 'Status',
        dataIndex: 'isActive',
        render: (isActive: boolean) => (
          <Tag color={isActive ? 'green' : 'red'}>{isActive ? 'Active' : 'Inactive'}</Tag>
        )
      },
      {
        title: 'Actions',
        render: (_, record) => (
          <Space>
            <Tooltip title="Edit client">
              <Button aria-label={`Edit ${record.name}`} icon={<EditOutlined />} onClick={() => handleEdit(record)} />
            </Tooltip>
            <Popconfirm
              title={
                record.isActive
                  ? `Are you sure you want to deactivate ${record.name}? This will not delete historical orders or receipts.`
                  : `Activate ${record.name}?`
              }
              okButtonProps={{ danger: record.isActive }}
              okText={record.isActive ? 'Yes, deactivate' : 'Yes, activate'}
              cancelText="Cancel"
              onConfirm={() => activeMutation.mutate({ id: record.id, isActive: !record.isActive })}
            >
              <Tooltip title={record.isActive ? 'Deactivate client' : 'Activate client'}>
                <Button
                  aria-label={`${record.isActive ? 'Deactivate' : 'Activate'} ${record.name}`}
                  danger={record.isActive}
                  icon={<PoweroffOutlined />}
                  loading={activeMutation.isPending}
                />
              </Tooltip>
            </Popconfirm>
          </Space>
        )
      }
    ],
    [activeMutation, handleEdit]
  );

  return (
    <>
      <PageHeader
        title="Clients"
        actions={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            Add Client
          </Button>
        }
      />

      <Space className="filter-row">
        <Switch checked={isShowingInactive} onChange={handleInactiveToggle} />
        <Typography.Text>Show inactive clients</Typography.Text>
      </Space>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={clientsQuery.data?.data ?? []}
        loading={clientsQuery.isLoading}
        onChange={handleTableChange}
        pagination={{
          current: clientsQuery.data?.meta.page ?? page,
          pageSize: DEFAULT_PAGE_SIZE,
          total: clientsQuery.data?.meta.total ?? 0,
          showSizeChanger: false
        }}
        locale={tableLocale('No clients found.')}
      />

      <Modal
        title={editingClient ? 'Edit Client' : 'Add Client'}
        open={isModalOpen}
        onCancel={handleModalCancel}
        onOk={() => form.submit()}
        confirmLoading={saveMutation.isPending}
        okText="Save"
      >
        <Form form={form} layout="vertical" onFinish={(values) => saveMutation.mutate(values)}>
          <Form.Item name="name" label="Name" rules={[{ required: true, message: 'Name is required' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="contactPerson" label="Contact Person">
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="Phone">
            <Input />
          </Form.Item>
          <Form.Item name="address" label="Address">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
