import { API_BASE, USE_MOCK } from './config';
import { mockApi } from './mock';
import type { Api } from '../types';

export class ApiError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

let token: string | null = null;

export function setApiToken(next: string | null) {
  token = next;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  });

  let data: any = null;
  try { data = await res.json(); } catch { /* non-JSON error */ }

  if (!res.ok) {
    throw new ApiError(
      data?.error?.code ?? 'REQUEST_FAILED',
      data?.error?.message ?? `Request failed (${res.status})`,
    );
  }
  return data as T;
}

const liveApi: Api = {
  requestOtp: (email) => request('/auth/otp/request', { method: 'POST', body: JSON.stringify({ email }) }),
  verifyOtp: (email, code) => request('/auth/otp/verify', { method: 'POST', body: JSON.stringify({ email, code }) }),
  me: () => request('/me'),
  assets: () => request('/assets'),
  quotes: () => request('/quotes'),
  placeTrade: (input) => request('/trades', { method: 'POST', body: JSON.stringify(input) }),
  trades: () => request('/trades'),
  trade: (id) => request(`/trades/${encodeURIComponent(id)}`),
  ledger: () => request('/wallet/ledger'),
  placePosition: (input) => request('/positions', { method: 'POST', body: JSON.stringify(input) }),
  positions: () => request('/positions'),
  closePosition: (id) => request(`/positions/${encodeURIComponent(id)}/close`, { method: 'POST' }),
};

export const api: Api = USE_MOCK ? mockApi : liveApi;
