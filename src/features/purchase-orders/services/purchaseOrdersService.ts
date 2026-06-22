import { API } from '../../../config/api';
import { requestData, requestPage } from '../../../shared/services/apiClient';
import { PurchaseOrder, PurchaseOrderListItem } from '../../../shared/types/domain';

export function listPurchaseOrders(params: Record<string, unknown> = {}) {
  return requestPage<PurchaseOrderListItem>({ url: API.PURCHASE_ORDERS.LIST, method: 'GET', params });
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

export function updatePurchaseOrderStatus(id: number, status: string) {
  return requestData<PurchaseOrder>({ url: API.PURCHASE_ORDERS.STATUS(id), method: 'PATCH', data: { status } });
}

export function cancelPurchaseOrder(id: number) {
  return requestData<PurchaseOrder>({ url: API.PURCHASE_ORDERS.DETAIL(id), method: 'DELETE' });
}
