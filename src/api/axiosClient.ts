import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { storage } from '@/utils/storage';

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL;
export const API_BASE_URL =
  rawBaseUrl !== undefined
    ? rawBaseUrl.replace(/\/$/, '')
    : import.meta.env.PROD
      ? ''
      : 'http://localhost:8000';

export const USE_MOCK_API = import.meta.env.VITE_USE_MOCK_API === 'true';
export const ALLOW_MOCK_FALLBACK = import.meta.env.VITE_ALLOW_MOCK_FALLBACK !== 'false';

type UnauthorizedListener = (reason: 'expired' | 'unauthorized') => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function subscribeUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

function notifyUnauthorized(reason: 'expired' | 'unauthorized'): void {
  unauthorizedListeners.forEach((cb) => cb(reason));
}

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const tokens = storage.getTokens();
  if (tokens) {
    if (storage.isTokenExpired(tokens)) {
      storage.clearSession();
      notifyUnauthorized('expired');
      return Promise.reject(new axios.Cancel('Session expired. Please sign in again.'));
    }
    config.headers.Authorization = `${tokens.tokenType} ${tokens.accessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ detail?: string | Array<{ msg?: string }>; message?: string }>) => {
    if (error.response?.status === 401) {
      storage.clearSession();
      notifyUnauthorized('unauthorized');
    }
    const detail = error.response?.data?.detail;
    const formattedDetail = Array.isArray(detail)
      ? detail.map((d) => d?.msg).filter(Boolean).join(', ')
      : detail;
    const serverMsg =
      error.response?.data?.message ||
      formattedDetail ||
      error.message ||
      'Unexpected API error';
    return Promise.reject(new Error(serverMsg));
  }
);
