import { API } from '../../../config/api';
import { requestData, requestPage } from '../../../shared/services/apiClient';
import { InventoryItem } from '../../../shared/types/domain';

export function listInventory(params: Record<string, unknown> = {}) {
  return requestPage<InventoryItem>({ url: API.INVENTORY.LIST, method: 'GET', params });
}

export function getInventorySummary() {
  return requestData<{
    totalItems: number;
    totalInventoryValue?: number;
    remainingMaterialValue: number;
    consumedMaterialValue: number;
    lowStockCount: number;
    outOfStockCount: number;
  }>({
    url: API.INVENTORY.SUMMARY,
    method: 'GET'
  });
}

export function createInventoryItem(data: Partial<InventoryItem>) {
  return requestData<InventoryItem>({ url: API.INVENTORY.LIST, method: 'POST', data });
}

export function updateInventoryItem(id: number, data: Partial<InventoryItem>) {
  return requestData<InventoryItem>({ url: API.INVENTORY.DETAIL(id), method: 'PATCH', data });
}

export function deleteInventoryItem(id: number) {
  return requestData<{ deleted: true }>({ url: API.INVENTORY.DETAIL(id), method: 'DELETE' });
}
