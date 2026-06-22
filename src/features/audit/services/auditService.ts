import { API } from '../../../config/api';
import { requestData, requestPage } from '../../../shared/services/apiClient';
import { AuditLog } from '../../../shared/types/domain';

export function listAuditLogs(params: Record<string, unknown> = {}) {
  return requestPage<AuditLog>({ url: API.AUDIT.LIST, method: 'GET', params });
}

export function getAuditLog(id: number) {
  return requestData<AuditLog>({ url: API.AUDIT.DETAIL(id), method: 'GET' });
}

export function createAuditLog(data: Record<string, unknown>) {
  return requestData<AuditLog>({ url: API.AUDIT.LIST, method: 'POST', data });
}

export function updateAuditLog(id: number, data: Record<string, unknown>) {
  return requestData<AuditLog>({ url: API.AUDIT.DETAIL(id), method: 'PATCH', data });
}
