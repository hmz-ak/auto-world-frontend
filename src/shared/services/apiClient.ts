import axios, { AxiosError, AxiosRequestConfig } from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000',
  withCredentials: true
});

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: NonNullable<ApiEnvelope<T[]>['meta']>;
}

export interface NormalizedError {
  message: string;
  code?: string;
}

function normalizeError(error: unknown): NormalizedError {
  if (error instanceof AxiosError) {
    const responseData = error.response?.data as { message?: string | string[] } | undefined;
    const message = Array.isArray(responseData?.message)
      ? responseData.message.join(', ')
      : responseData?.message ?? error.message;
    return { message, code: String(error.response?.status ?? '') };
  }

  return { message: 'Something went wrong' };
}

export async function requestData<T>(config: AxiosRequestConfig): Promise<T> {
  try {
    const response = await apiClient.request<ApiEnvelope<T>>(config);
    return response.data.data;
  } catch (error) {
    throw normalizeError(error);
  }
}

export async function requestPage<T>(config: AxiosRequestConfig): Promise<PaginatedResponse<T>> {
  try {
    const response = await apiClient.request<ApiEnvelope<T[]>>(config);
    return {
      data: response.data.data,
      meta: response.data.meta ?? { total: 0, page: 1, limit: 20, totalPages: 0 }
    };
  } catch (error) {
    throw normalizeError(error);
  }
}

export default apiClient;
