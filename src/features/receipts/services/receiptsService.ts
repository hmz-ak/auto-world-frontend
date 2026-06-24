import { API } from '../../../config/api';
import { requestData, requestPage } from '../../../shared/services/apiClient';
import { Receipt, ReceiptListItem, ReceiptPrint } from '../../../shared/types/domain';

export function listReceipts(params: Record<string, unknown> = {}) {
  return requestPage<ReceiptListItem>({ url: API.RECEIPTS.LIST, method: 'GET', params });
}

export function getReceipt(id: number) {
  return requestData<Receipt>({ url: API.RECEIPTS.DETAIL(id), method: 'GET' });
}

export function createReceipt(data: Record<string, unknown>) {
  return requestData<Receipt>({ url: API.RECEIPTS.LIST, method: 'POST', data });
}

export function updateReceipt(id: number, data: Record<string, unknown>) {
  return requestData<Receipt>({ url: API.RECEIPTS.DETAIL(id), method: 'PATCH', data });
}

export function deleteReceipt(id: number) {
  return requestData<{ deleted: true }>({ url: API.RECEIPTS.DETAIL(id), method: 'DELETE' });
}

export function getReceiptPrint(id: number) {
  return requestData<ReceiptPrint>({ url: API.RECEIPTS.PRINT(id), method: 'GET' });
}
