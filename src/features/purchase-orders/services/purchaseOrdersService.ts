import { API } from '../../../config/api';
import { requestData, requestPage } from '../../../shared/services/apiClient';
import { PurchaseOrder } from '../../../shared/types/domain';

export function listPurchaseOrders(params: Record<string, unknown> = {}) {
  return requestPage<PurchaseOrder>({ url: API.PURCHASE_ORDERS.LIST, method: 'GET', params });
}

export function getPurchaseOrder(id: number) {
  return requestData<PurchaseOrder>({ url: API.PURCHASE_ORDERS.DETAIL(id), method: 'GET' });
}

export function createPurchaseOrder(data: Record<string, unknown>) {
  return requestData<PurchaseOrder>({ url: API.PURCHASE_ORDERS.LIST, method: 'POST', data });
}

export function updatePurchaseOrder(id: number, data: Record<string, unknown>) {
  return requestData<PurchaseOrder>({ url: API.PURCHASE_ORDERS.DETAIL(id), method: 'PATCH', data });
}

export function cancelPurchaseOrder(id: number) {
  return requestData<PurchaseOrder>({ url: API.PURCHASE_ORDERS.DETAIL(id), method: 'DELETE' });
}
