import { API } from '../../../config/api';
import { requestData, requestPage } from '../../../shared/services/apiClient';
import { AuditLog, Client, InventoryItem, ManufacturingProcessSheet } from '../../../shared/types/domain';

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

export function listManufacturingRecords(params: Record<string, unknown> = {}) {
  return requestPage<AuditLog>({ url: API.MANUFACTURING.LIST, method: 'GET', params });
}

export function getManufacturingRecord(id: number) {
  return requestData<AuditLog>({ url: API.MANUFACTURING.DETAIL(id), method: 'GET' });
}

export function createManufacturingRecord(data: Record<string, unknown>) {
  return requestData<AuditLog>({ url: API.MANUFACTURING.LIST, method: 'POST', data });
}

export function updateManufacturingProcessStep(
  id: number,
  data: { phase: string; status: string; rawMaterialInventoryItemId?: number }
) {
  return requestData<AuditLog>({ url: API.MANUFACTURING.PROCESS_STEP(id), method: 'POST', data });
}

export function listManufacturingProcessSheets(manufacturingRecordId: number) {
  return requestData<ManufacturingProcessSheet[]>({
    url: API.MANUFACTURING.PROCESS_SHEETS(manufacturingRecordId),
    method: 'GET'
  });
}

export function createManufacturingProcessSheet(
  manufacturingRecordId: number,
  data: Record<string, unknown>
) {
  return requestData<ManufacturingProcessSheet>({
    url: API.MANUFACTURING.PROCESS_SHEETS(manufacturingRecordId),
    method: 'POST',
    data
  });
}

export function updateManufacturingProcessSheetStep(
  sheetId: number,
  data: { phase: string; status: string; rawMaterialInventoryItemId?: number }
) {
  return requestData<ManufacturingProcessSheet>({
    url: API.MANUFACTURING.PROCESS_SHEET_STEP(sheetId),
    method: 'POST',
    data
  });
}

export function listManufacturingClients() {
  return requestPage<Client>({ url: API.CLIENTS.LIST, method: 'GET', params: { limit: 100, isActive: true } });
}

export function listRawMaterialInventory() {
  return requestPage<InventoryItem>({
    url: API.INVENTORY.LIST,
    method: 'GET',
    params: { limit: 100, category: 'RAW_MATERIAL' }
  });
}
