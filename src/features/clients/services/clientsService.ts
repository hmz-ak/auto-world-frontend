import { API } from '../../../config/api';
import { requestData, requestPage } from '../../../shared/services/apiClient';
import { Client } from '../../../shared/types/domain';

export function listClients(params: Record<string, unknown> = {}) {
  return requestPage<Client>({ url: API.CLIENTS.LIST, method: 'GET', params });
}

export function createClient(data: Partial<Client>) {
  return requestData<Client>({ url: API.CLIENTS.LIST, method: 'POST', data });
}

export function updateClient(id: number, data: Partial<Client>) {
  return requestData<Client>({ url: API.CLIENTS.DETAIL(id), method: 'PATCH', data });
}

export function deleteClient(id: number) {
  return requestData<Client>({ url: API.CLIENTS.DETAIL(id), method: 'DELETE' });
}
