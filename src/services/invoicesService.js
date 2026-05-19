import { apiRequest, normalizeListResponse } from './apiClient';

export async function listInvoices({ q, status, page = 1, pageSize = 10, signal } = {}) {
  const raw = await apiRequest('/invoices', {
    query: { q, status, page, pageSize },
    signal,
  });
  return normalizeListResponse(raw);
}

export async function createInvoice(payload, { signal } = {}) {
  return apiRequest('/invoices', { method: 'POST', body: payload, signal });
}

export async function updateInvoice(id, payload, { signal } = {}) {
  return apiRequest(`/invoices/${encodeURIComponent(id)}`, { method: 'PUT', body: payload, signal });
}

export async function deleteInvoice(id, { signal } = {}) {
  return apiRequest(`/invoices/${encodeURIComponent(id)}`, { method: 'DELETE', signal });
}

