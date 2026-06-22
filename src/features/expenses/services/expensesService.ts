import { API } from '../../../config/api';
import { requestData, requestPage } from '../../../shared/services/apiClient';
import { Expense } from '../../../shared/types/domain';

export function listExpenses(params: Record<string, unknown> = {}) {
  return requestPage<Expense>({ url: API.EXPENSES.LIST, method: 'GET', params });
}

export function getExpensesSummary(params: Record<string, unknown> = {}) {
  return requestData<{ totalExpenses: number; byCategory: Array<{ category: string; total: number }> }>({
    url: API.EXPENSES.SUMMARY,
    method: 'GET',
    params
  });
}

export function createExpense(data: Record<string, unknown>) {
  return requestData<Expense>({ url: API.EXPENSES.LIST, method: 'POST', data });
}

export function updateExpense(id: number, data: Record<string, unknown>) {
  return requestData<Expense>({ url: API.EXPENSES.DETAIL(id), method: 'PATCH', data });
}

export function deleteExpense(id: number) {
  return requestData<{ deleted: true }>({ url: API.EXPENSES.DETAIL(id), method: 'DELETE' });
}
