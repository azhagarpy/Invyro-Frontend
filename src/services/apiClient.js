export class ApiError extends Error {
  constructor(message, { status, url, body } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status ?? null;
    this.url = url ?? null;
    this.body = body;
  }
}

const AUTH_TOKEN_KEY = 'invoice_auth_token';

export function getAuthToken() {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(AUTH_TOKEN_KEY) || '';
}

export function setAuthToken(token) {
  if (typeof window === 'undefined') return;
  if (token) window.localStorage.setItem(AUTH_TOKEN_KEY, token);
  else window.localStorage.removeItem(AUTH_TOKEN_KEY);
}

export function clearAuthToken() {
  setAuthToken('');
}

function getApiBaseUrl() {
  // Prefer explicit env base URL first; otherwise use proxy-friendly relative /api.
  const fromEnv = import.meta?.env?.VITE_API_BASE_URL;
  if (fromEnv && String(fromEnv).trim().length > 0) return String(fromEnv).replace(/\/+$/, '');
  return '/api';
}

export function buildApiUrl(path = '') {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = String(path || '');
  if (!normalizedPath) return baseUrl;
  if (normalizedPath.startsWith('/')) return `${baseUrl}${normalizedPath}`;
  return `${baseUrl}/${normalizedPath}`;
}

function toQueryString(query) {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      for (const v of value) params.append(key, String(v));
      continue;
    }
    if (value === '') continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

async function parseJsonSafe(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function apiRequest(path, { method = 'GET', query, body, headers, signal } = {}) {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${path}${toQueryString(query)}`;
  const token = getAuthToken();

  const res = await fetch(url, {
    method,
    headers: {
      'Accept': 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers || {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  const parsed = await parseJsonSafe(res);
  if (!res.ok) {
    const message =
      (parsed && typeof parsed === 'object' && parsed.error) ||
      (parsed && typeof parsed === 'object' && parsed.message) ||
      res.statusText ||
      'Request failed';
    throw new ApiError(String(message), { status: res.status, url, body: parsed });
  }

  return parsed;
}

export async function apiBlobRequest(path, { method = 'GET', query, body, headers, signal } = {}) {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${path}${toQueryString(query)}`;
  const token = getAuthToken();

  const res = await fetch(url, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers || {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  if (!res.ok) {
    const text = await res.text();
    let parsed = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }
    const message =
      (parsed && typeof parsed === 'object' && parsed.error) ||
      (parsed && typeof parsed === 'object' && parsed.message) ||
      res.statusText ||
      'Request failed';
    throw new ApiError(String(message), { status: res.status, url, body: parsed });
  }

  return res.blob();
}

export function normalizeListResponse(raw) {
  // Accept either:
  // 1) { data: [...], meta: { page, pageSize, total } }
  // 2) { items: [...], ... }
  // 3) [...]
  if (Array.isArray(raw)) return { data: raw, meta: { page: 1, pageSize: raw.length, total: raw.length } };
  if (!raw || typeof raw !== 'object') return { data: [], meta: { page: 1, pageSize: 0, total: 0 } };

  const data = Array.isArray(raw.data) ? raw.data : Array.isArray(raw.items) ? raw.items : [];
  const meta = raw.meta && typeof raw.meta === 'object' ? raw.meta : {};

  const page = Number(meta.page || raw.page || 1);
  const pageSize = Number(meta.pageSize || meta.limit || raw.pageSize || raw.limit || data.length || 10);
  const total = Number(meta.total || raw.total || data.length || 0);

  return { data, meta: { page, pageSize, total } };
}
