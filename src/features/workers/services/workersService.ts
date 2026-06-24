import { API } from '../../../config/api';
import { requestData, requestPage } from '../../../shared/services/apiClient';
import { Worker } from '../../../shared/types/domain';

export interface SalaryPreview {
  workerId: number;
  workerName: string;
  weeklySalary: number;
  pendingAdvance: number;
  netPayment: number;
  isProcessedForWeek: boolean;
}

export interface SalaryPreviewResponse {
  paymentDate: string;
  weekNumber: number;
  isTodaySaturday: boolean;
  workers: SalaryPreview[];
  totalGross: number;
  totalAdvanceToDeduct: number;
  totalNet: number;
}

export interface SalaryProcessResult {
  processed: number;
  totalGrossPaid: number;
  totalAdvanceDeducted: number;
  totalNetPaid: number;
  paymentDate: string;
}

export function listWorkers(params: Record<string, unknown> = {}) {
  return requestPage<Worker>({ url: API.WORKERS.LIST, method: 'GET', params });
}

export function getWorker(id: number) {
  return requestData<Worker>({ url: API.WORKERS.DETAIL(id), method: 'GET' });
}

export function createWorker(data: Partial<Worker>) {
  return requestData<Worker>({ url: API.WORKERS.LIST, method: 'POST', data });
}

export function updateWorker(id: number, data: Partial<Worker>) {
  return requestData<Worker>({ url: API.WORKERS.DETAIL(id), method: 'PATCH', data });
}

export function deactivateWorker(id: number) {
  return requestData<Worker>({ url: API.WORKERS.DETAIL(id), method: 'DELETE' });
}

export function recordAdvance(id: number, data: { amount: number; reason?: string; takenOn: string }) {
  return requestData({ url: API.WORKERS.ADVANCE(id), method: 'POST', data });
}

export function listAdvances(id: number) {
  return requestData<Array<Record<string, unknown>>>({ url: API.WORKERS.ADVANCES(id), method: 'GET' });
}

export function listSalaryHistory(id: number) {
  return requestData<Array<Record<string, unknown>>>({ url: API.WORKERS.SALARY_HISTORY(id), method: 'GET' });
}

export function getSalaryPreview() {
  return requestData<SalaryPreviewResponse>({ url: API.WORKERS.SALARY_PREVIEW, method: 'GET' });
}

export function processAllSalaries(force = false) {
  return requestData<SalaryProcessResult>({
    url: API.WORKERS.PROCESS_ALL,
    method: 'POST',
    data: { force }
  });
}

export function processWorkerSalary(id: number, data: { paymentDate: string; grossAmount: number }) {
  return requestData<SalaryProcessResult>({
    url: API.WORKERS.PAY_ONE(id),
    method: 'POST',
    data: { force: true, ...data }
  });
}
