import { API } from '../../../config/api';
import { requestData, requestPage } from '../../../shared/services/apiClient';
import { RevenueEntry } from '../../../shared/types/domain';

export function listRevenue(params: Record<string, unknown> = {}) {
  return requestPage<RevenueEntry>({ url: API.REVENUE.LIST, method: 'GET', params });
}

export function getRevenueSummary(params: Record<string, unknown> = {}) {
  return requestData<{ totalRevenue: number; entryCount: number }>({
    url: API.REVENUE.SUMMARY,
    method: 'GET',
    params
  });
}

export function createRevenue(data: Record<string, unknown>) {
  return requestData<RevenueEntry>({ url: API.REVENUE.LIST, method: 'POST', data });
}

export function updateRevenue(id: number, data: Record<string, unknown>) {
  return requestData<RevenueEntry>({ url: API.REVENUE.DETAIL(id), method: 'PATCH', data });
}

export function deleteRevenue(id: number) {
  return requestData<{ deleted: true }>({ url: API.REVENUE.DETAIL(id), method: 'DELETE' });
}
