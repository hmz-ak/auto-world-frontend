import { API } from '../../../config/api';
import { requestData } from '../../../shared/services/apiClient';

export interface UserSession {
  id: number;
  username: string;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export async function login(payload: LoginPayload): Promise<{ user: UserSession }> {
  return requestData<{ user: UserSession }>({
    url: API.AUTH.LOGIN,
    method: 'POST',
    data: payload
  });
}

export async function logout(): Promise<{ loggedOut: boolean }> {
  return requestData<{ loggedOut: boolean }>({
    url: API.AUTH.LOGOUT,
    method: 'POST'
  });
}

export async function getMe(): Promise<UserSession> {
  return requestData<UserSession>({
    url: API.AUTH.ME,
    method: 'GET'
  });
}
