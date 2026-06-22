import { API } from '../../../config/api';
import { requestData } from '../../../shared/services/apiClient';
import { DashboardSummary, MonthlySeriesPoint, ProfitReport } from '../../../shared/types/domain';

export function getDashboardSummary() {
  return requestData<DashboardSummary>({ url: API.REPORTS.DASHBOARD_SUMMARY, method: 'GET' });
}

export function getMonthlySeries(params: Record<string, unknown> = {}) {
  return requestData<MonthlySeriesPoint[]>({ url: API.REPORTS.MONTHLY_SERIES, method: 'GET', params });
}

export function getProfitReport(params: Record<string, unknown> = {}) {
  return requestData<ProfitReport>({ url: API.REPORTS.PROFIT, method: 'GET', params });
}
