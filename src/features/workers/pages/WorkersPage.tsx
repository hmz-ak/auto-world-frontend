import { EyeOutlined, PlusOutlined } from '@ant-design/icons';
import { App, Button, Card, Drawer, Form, Input, InputNumber, Modal, Popconfirm, Skeleton, Space, Table, Tabs, Tooltip, Typography } from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, isSaturday, nextSaturday } from 'date-fns';
import PageHeader from '../../../shared/components/PageHeader';
import { useQueryErrorNotifications } from '../../../shared/hooks/useQueryErrorNotifications';
import { Worker } from '../../../shared/types/domain';
import { notifyApiError } from '../../../shared/utils/apiErrors';
import { formatCurrency } from '../../../shared/utils/formatters';
import { tableLocale } from '../../../shared/utils/tableLocale';
import {
  createWorker,
  deactivateWorker,
  getSalaryPreview,
  listAdvances,
  listSalaryHistory,
  listWorkers,
  processAllSalaries,
  processWorkerSalary,
  recordAdvance,
  updateWorker
} from '../services/workersService';
import type { SalaryPreview } from '../services/workersService';

interface WorkerFormValues {
  name: string;
  cnic?: string;
  phone?: string;
  role?: string;
  monthlySalary: number;
  joiningDate: string;
}

interface AdvanceFormValues {
  amount: number;
  reason?: string;
  takenOn: string;
}

interface SingleSalaryFormValues {
  paymentDate: string;
  salaryAmount: number;
}

export default function WorkersPage() {
  const [workerForm] = Form.useForm<WorkerFormValues>();
  const [advanceForm] = Form.useForm<AdvanceFormValues>();
  const [singleSalaryForm] = Form.useForm<SingleSalaryFormValues>();
  const { message, notification } = App.useApp();
  const queryClient = useQueryClient();
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);
  const [viewingWorker, setViewingWorker] = useState<Worker | null>(null);
  const [isWorkerModalOpen, setIsWorkerModalOpen] = useState(false);
  const [isAdvanceModalOpen, setIsAdvanceModalOpen] = useState(false);
  const [isSingleSalaryModalOpen, setIsSingleSalaryModalOpen] = useState(false);
  const [isProcessModalOpen, setIsProcessModalOpen] = useState(false);
  const [processingSalaryWorker, setProcessingSalaryWorker] = useState<SalaryPreview | null>(null);
  const isTodaySaturday = new Date().getDay() === 6;
  const paymentDate = isSaturday(new Date()) ? new Date() : nextSaturday(new Date());
  const watchedSalaryAmount = Number(Form.useWatch('salaryAmount', singleSalaryForm) ?? 0);
  const settlementPendingAdvance = Number(processingSalaryWorker?.pendingAdvance ?? viewingWorker?.pendingAdvance ?? 0);
  const settlementSalaryAmount = Math.max(0, watchedSalaryAmount);
  const settlementAdvanceDeducted = Math.min(settlementSalaryAmount, settlementPendingAdvance);
  const settlementNetPaid = Math.max(0, settlementSalaryAmount - settlementAdvanceDeducted);
  const settlementRemainingAdvance = Math.max(0, settlementPendingAdvance - settlementAdvanceDeducted);
  const processPaymentTooltip = isTodaySaturday
    ? 'Click to process all worker salaries for this week'
    : 'Salary payments can only be processed on Saturdays';
  const workersQuery = useQuery({ queryKey: ['workers'], queryFn: () => listWorkers() });
  const previewQuery = useQuery({ queryKey: ['salary-preview'], queryFn: getSalaryPreview });
  const advancesQuery = useQuery({
    queryKey: ['advances', viewingWorker?.id],
    queryFn: () => listAdvances(viewingWorker?.id ?? 0),
    enabled: Boolean(viewingWorker)
  });
  const salaryHistoryQuery = useQuery({
    queryKey: ['salary-history', viewingWorker?.id],
    queryFn: () => listSalaryHistory(viewingWorker?.id ?? 0),
    enabled: Boolean(viewingWorker)
  });
  useQueryErrorNotifications(notification, [workersQuery, previewQuery, advancesQuery, salaryHistoryQuery]);

  const saveMutation = useMutation({
    mutationFn: (values: WorkerFormValues) => editingWorker ? updateWorker(editingWorker.id, values) : createWorker(values),
    onSuccess: async () => {
      message.success('Worker saved');
      setIsWorkerModalOpen(false);
      setEditingWorker(null);
      workerForm.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['workers'] });
      await queryClient.invalidateQueries({ queryKey: ['salary-preview'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });
  const advanceMutation = useMutation({
    mutationFn: (values: AdvanceFormValues) => recordAdvance(viewingWorker?.id ?? 0, values),
    onSuccess: async (_result, values) => {
      message.success(`Advance of ${formatCurrency(values.amount)} recorded for ${viewingWorker?.name ?? 'worker'}.`);
      setIsAdvanceModalOpen(false);
      advanceForm.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['workers'] });
      await queryClient.invalidateQueries({ queryKey: ['advances'] });
      await queryClient.invalidateQueries({ queryKey: ['salary-preview'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });
  const deactivateMutation = useMutation({
    mutationFn: deactivateWorker,
    onSuccess: async () => {
      message.success('Worker deactivated.');
      await queryClient.invalidateQueries({ queryKey: ['workers'] });
      await queryClient.invalidateQueries({ queryKey: ['salary-preview'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });
  const processMutation = useMutation({
    mutationFn: () => processAllSalaries(false),
    onSuccess: async (result) => {
      notification.success({
        message: 'Salary payment processed',
        description: `${result.processed} workers paid. Total ${formatCurrency(result.totalNetPaid)}. Advance deducted ${formatCurrency(result.totalAdvanceDeducted)}.`
      });
      setIsProcessModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['workers'] });
      await queryClient.invalidateQueries({ queryKey: ['salary-preview'] });
      await queryClient.invalidateQueries({ queryKey: ['expenses'] });
      await queryClient.invalidateQueries({ queryKey: ['expenses-summary'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      await queryClient.invalidateQueries({ queryKey: ['monthly-series'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });
  const singleSalaryMutation = useMutation({
    mutationFn: (values: SingleSalaryFormValues) =>
      processWorkerSalary(processingSalaryWorker?.workerId ?? viewingWorker?.id ?? 0, {
        paymentDate: values.paymentDate,
        grossAmount: values.salaryAmount
      }),
    onSuccess: async (result) => {
      notification.success({
        message: 'Salary payment processed',
        description: `${processingSalaryWorker?.workerName ?? viewingWorker?.name ?? 'Worker'} paid ${formatCurrency(result.totalNetPaid)} on ${result.paymentDate}. Advance deducted ${formatCurrency(result.totalAdvanceDeducted)}.`
      });
      setIsSingleSalaryModalOpen(false);
      setProcessingSalaryWorker(null);
      singleSalaryForm.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['workers'] });
      await queryClient.invalidateQueries({ queryKey: ['salary-preview'] });
      await queryClient.invalidateQueries({ queryKey: ['salary-history'] });
      await queryClient.invalidateQueries({ queryKey: ['expenses'] });
      await queryClient.invalidateQueries({ queryKey: ['expenses-summary'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      await queryClient.invalidateQueries({ queryKey: ['monthly-series'] });
    },
    onError: (error) => notifyApiError(notification, error)
  });

  const columns = useMemo<ColumnsType<Worker>>(
    () => [
      { title: 'Name', dataIndex: 'name' },
      { title: 'CNIC', dataIndex: 'cnic' },
      { title: 'Role', dataIndex: 'role' },
      { title: 'Monthly Salary', render: (_, record) => formatCurrency(record.monthlySalary) },
      { title: 'Weekly Salary', render: (_, record) => formatCurrency(record.weeklySalary) },
      { title: 'Pending Advance', render: (_, record) => formatCurrency(record.pendingAdvance) },
      {
        title: 'Actions',
        render: (_, record) => (
          <Space>
            <Button aria-label="View worker" icon={<EyeOutlined />} onClick={() => setViewingWorker(record)} />
            <Button onClick={() => handleEdit(record)}>Edit</Button>
            <Popconfirm
              title={`Deactivate ${record.name}? They will no longer appear in salary processing until reactivated.`}
              onConfirm={() => deactivateMutation.mutate(record.id)}
              okText="Yes, deactivate"
              cancelText="Cancel"
              okButtonProps={{ danger: true }}
            >
              <Button danger loading={deactivateMutation.isPending}>Deactivate</Button>
            </Popconfirm>
          </Space>
        )
      }
    ],
    [deactivateMutation]
  );

  const handleAdd = () => {
    setEditingWorker(null);
    workerForm.resetFields();
    setIsWorkerModalOpen(true);
  };

  const handleEdit = (worker: Worker) => {
    setEditingWorker(worker);
    workerForm.setFieldsValue({
      name: worker.name,
      cnic: worker.cnic ?? undefined,
      phone: worker.phone ?? undefined,
      role: worker.role ?? undefined,
      monthlySalary: Number(worker.monthlySalary),
      joiningDate: worker.joiningDate
    });
    setIsWorkerModalOpen(true);
  };

  const handleProcessAll = () => setIsProcessModalOpen(true);

  const handleOpenSingleSalaryModal = (salaryWorker?: SalaryPreview) => {
    const workerPreview = salaryWorker ?? (viewingWorker ? {
      workerId: viewingWorker.id,
      workerName: viewingWorker.name,
      weeklySalary: Number(viewingWorker.weeklySalary),
      pendingAdvance: Number(viewingWorker.pendingAdvance),
      netPayment: Math.max(0, Number(viewingWorker.weeklySalary) - Number(viewingWorker.pendingAdvance)),
      isProcessedForWeek: false
    } : null);
    if (!workerPreview) {
      return;
    }
    setProcessingSalaryWorker(workerPreview);
    singleSalaryForm.setFieldsValue({
      paymentDate: salaryWorker ? (previewQuery.data?.paymentDate ?? format(paymentDate, 'yyyy-MM-dd')) : format(new Date(), 'yyyy-MM-dd'),
      salaryAmount: workerPreview.weeklySalary
    });
    setIsSingleSalaryModalOpen(true);
  };

  const handleCloseSingleSalaryModal = () => {
    setIsSingleSalaryModalOpen(false);
    setProcessingSalaryWorker(null);
    singleSalaryForm.resetFields();
  };

  return (
    <>
      <PageHeader title="Workers & Salaries" />
      <Tabs
        items={[
          {
            key: 'workers',
            label: 'Workers',
            children: (
              <>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd} className="filter-row">Add Worker</Button>
                <Table rowKey="id" columns={columns} dataSource={workersQuery.data?.data ?? []} loading={workersQuery.isLoading} locale={tableLocale('No workers added yet.')} />
              </>
            )
          },
          {
            key: 'salary',
            label: 'Process Saturday Payment',
            children: (
              <Card title="Process Weekly Salary Payment">
                <Table
                  rowKey="workerId"
                  dataSource={previewQuery.data?.workers ?? []}
                  columns={[
                    { title: 'Worker Name', dataIndex: 'workerName' },
                    { title: 'Weekly Salary', render: (_, record) => formatCurrency(record.weeklySalary) },
                    { title: 'Pending Advance', render: (_, record) => formatCurrency(record.pendingAdvance) },
                    { title: 'Net Payment', render: (_, record) => formatCurrency(record.netPayment) },
                    {
                      title: 'Actions',
                      render: (_, record: SalaryPreview) => (
                        <Button
                          type="primary"
                          disabled={record.isProcessedForWeek}
                          onClick={() => handleOpenSingleSalaryModal(record)}
                        >
                          {record.isProcessedForWeek ? 'Processed' : 'Process Salary'}
                        </Button>
                      )
                    }
                  ]}
                  loading={previewQuery.isLoading}
                  pagination={false}
                  locale={tableLocale('No workers added yet.')}
                />
                <Space direction="vertical" size="middle">
                  <Tooltip title={processPaymentTooltip}>
                    <span>
                      <Button type="primary" disabled={!isTodaySaturday} onClick={handleProcessAll}>Process All Payments</Button>
                    </span>
                  </Tooltip>
                  <Typography.Text type="secondary">Next payment date: Saturday, {format(paymentDate, 'dd MMM yyyy')}</Typography.Text>
                  <Typography.Text type="secondary">Pending advances are deducted automatically.</Typography.Text>
                </Space>
              </Card>
            )
          }
        ]}
      />
      <Modal title={editingWorker ? 'Edit Worker' : 'Add Worker'} open={isWorkerModalOpen} onCancel={() => setIsWorkerModalOpen(false)} onOk={() => workerForm.submit()} confirmLoading={saveMutation.isPending}>
        <Form form={workerForm} layout="vertical" onFinish={(values) => saveMutation.mutate(values)}>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="cnic" label="CNIC"><Input /></Form.Item>
          <Form.Item name="phone" label="Phone"><Input /></Form.Item>
          <Form.Item name="role" label="Role"><Input /></Form.Item>
          <Form.Item name="monthlySalary" label="Monthly Salary" rules={[{ required: true }]}><InputNumber min={0} precision={2} style={{ width: '100%' }} /></Form.Item>
          <Form.Item shouldUpdate noStyle>
            {() => <Typography.Text type="secondary">Weekly Salary = {formatCurrency(Number(workerForm.getFieldValue('monthlySalary') ?? 0) / 4)}</Typography.Text>}
          </Form.Item>
          <Form.Item name="joiningDate" label="Joining Date" rules={[{ required: true }]}><Input type="date" /></Form.Item>
        </Form>
      </Modal>
      <Drawer title="Worker Details" open={Boolean(viewingWorker)} onClose={() => setViewingWorker(null)} width={720}>
        <Typography.Title level={4}>{viewingWorker?.name}</Typography.Title>
        <Space wrap>
          <Button type="primary" onClick={() => setIsAdvanceModalOpen(true)}>Record Advance (Peshgi)</Button>
          <Button onClick={() => handleOpenSingleSalaryModal()}>Process Salary</Button>
        </Space>
        {advancesQuery.isLoading || salaryHistoryQuery.isLoading ? (
          <Skeleton active paragraph={{ rows: 4 }} />
        ) : (
          <Tabs
            items={[
              {
                key: 'advances',
                label: 'Advances',
                children: <Table rowKey="id" dataSource={advancesQuery.data ?? []} loading={advancesQuery.isLoading} locale={tableLocale('No advances recorded yet.')} columns={[{ title: 'Date', dataIndex: 'takenOn' }, { title: 'Amount', dataIndex: 'amount' }, { title: 'Reason', dataIndex: 'reason' }, { title: 'Deducted', dataIndex: 'isDeducted', render: (value) => value ? 'Yes' : 'No' }]} />
              },
              {
                key: 'salary',
                label: 'Salary History',
                children: <Table rowKey="id" dataSource={salaryHistoryQuery.data ?? []} loading={salaryHistoryQuery.isLoading} locale={tableLocale('No salary payments recorded yet.')} columns={[{ title: 'Date', dataIndex: 'paymentDate' }, { title: 'Week #', dataIndex: 'weekNumber' }, { title: 'Gross', dataIndex: 'grossAmount' }, { title: 'Advance Deducted', dataIndex: 'advanceDeducted' }, { title: 'Net Paid', dataIndex: 'netAmount' }]} />
              }
            ]}
          />
        )}
      </Drawer>
      <Modal title="Record Advance" open={isAdvanceModalOpen} onCancel={() => setIsAdvanceModalOpen(false)} onOk={() => advanceForm.submit()} confirmLoading={advanceMutation.isPending}>
        <Form form={advanceForm} layout="vertical" onFinish={(values) => advanceMutation.mutate(values)}>
          <Form.Item name="amount" label="Amount" rules={[{ required: true }]}><InputNumber min={1} precision={2} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="takenOn" label="Taken On" rules={[{ required: true }]}><Input type="date" /></Form.Item>
          <Form.Item name="reason" label="Reason"><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>
      <Modal
        title={`Process salary${processingSalaryWorker ? ` for ${processingSalaryWorker.workerName}` : viewingWorker ? ` for ${viewingWorker.name}` : ''}`}
        open={isSingleSalaryModalOpen}
        onCancel={handleCloseSingleSalaryModal}
        onOk={() => singleSalaryForm.submit()}
        okText="Process Salary"
        confirmLoading={singleSalaryMutation.isPending}
      >
        <Form form={singleSalaryForm} layout="vertical" onFinish={(values) => singleSalaryMutation.mutate(values)}>
          <Form.Item name="paymentDate" label="Payment Date" rules={[{ required: true }]}>
            <Input type="date" />
          </Form.Item>
          <Form.Item name="salaryAmount" label="Salary Amount" rules={[{ required: true }]}>
            <InputNumber min={1} precision={2} style={{ width: '100%' }} />
          </Form.Item>
          <Space direction="vertical" size={4} style={{ width: '100%' }}>
            <Typography.Text strong>Final Settlement</Typography.Text>
            <Typography.Text>Salary to process: {formatCurrency(settlementSalaryAmount)}</Typography.Text>
            <Typography.Text>Pending advance: {formatCurrency(settlementPendingAdvance)}</Typography.Text>
            <Typography.Text>Advance deducted: {formatCurrency(settlementAdvanceDeducted)}</Typography.Text>
            <Typography.Text>Net payment: {formatCurrency(settlementNetPaid)}</Typography.Text>
            <Typography.Text>Remaining advance: {formatCurrency(settlementRemainingAdvance)}</Typography.Text>
          </Space>
        </Form>
      </Modal>
      <Modal
        title="Process all weekly payments?"
        open={isProcessModalOpen}
        onCancel={() => setIsProcessModalOpen(false)}
        onOk={() => processMutation.mutate()}
        okText="Confirm & Process"
        confirmLoading={processMutation.isPending}
      >
        <Typography.Paragraph>Pending advances will be deducted automatically.</Typography.Paragraph>
      </Modal>
    </>
  );
}
