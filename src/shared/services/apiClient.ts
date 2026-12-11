import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../stores/authStore';
import { ApiErrorResponse, ApiSuccessResponse } from '../types/api.types';
import { AuthUser } from '../types/auth.types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

interface RetryableRequest extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  try {
    const response = await axios.post<
      ApiSuccessResponse<{ accessToken: string; user: AuthUser }>
    >(`${API_BASE_URL}/auth/refresh`, {}, { withCredentials: true });
    const { accessToken, user } = response.data.data;
    useAuthStore.getState().setSession(user, accessToken);
    return accessToken;
  } catch {
    useAuthStore.getState().clearSession();
    return null;
  }
}

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as RetryableRequest | undefined;
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      originalRequest._retry = true;
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      const newToken = await refreshPromise;
      if (newToken) {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      }
    }
    return Promise.reject(error);
  },
);

function formatFieldName(field: string): string {
  return field
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function extractValidationMessages(details: unknown): string[] {
  if (!details || typeof details !== 'object') return [];
  const d = details as Record<string, unknown>;
  const messages: string[] = [];

  if (Array.isArray(d.formErrors)) {
    for (const msg of d.formErrors) {
      if (typeof msg === 'string' && msg.trim()) messages.push(msg.trim());
    }
  }

  const fieldMap =
    d.fieldErrors && typeof d.fieldErrors === 'object'
      ? (d.fieldErrors as Record<string, unknown>)
      : d;

  for (const [field, errs] of Object.entries(fieldMap)) {
    if (field === 'formErrors' || !Array.isArray(errs)) continue;
    for (const msg of errs) {
      if (typeof msg !== 'string' || !msg.trim()) continue;
      const clean = msg.trim();
      const isGeneric = /^(required|invalid|expected .+)$/i.test(clean);
      messages.push(
        isGeneric && field !== 'body' && field !== 'query' && field !== 'params'
          ? `${formatFieldName(field)}: ${clean}`
          : clean,
      );
    }
  }

  return Array.from(new Set(messages));
}

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const data = error.response?.data;
    const detailMessages = extractValidationMessages(data?.details);
    if (detailMessages.length > 0) {
      return detailMessages.slice(0, 3).join(' • ');
    }
    return data?.message || error.message || fallback;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

export function getApiErrorCode(error: unknown): string | undefined {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.code;
  }
  return undefined;
}

export function getApiErrorDetails<T = Record<string, unknown>>(error: unknown): T | undefined {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.details as T | undefined;
  }
  return undefined;
}
