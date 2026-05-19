import { apiRequest, normalizeListResponse } from './apiClient';

export async function listItems({ q, category, page = 1, pageSize = 10, signal } = {}) {
  const raw = await apiRequest('/items', {
    query: { q, category, page, pageSize },
    signal,
  });
  return normalizeListResponse(raw);
}

export async function createItem(payload, { signal } = {}) {
  return apiRequest('/items', { method: 'POST', body: payload, signal });
}

export async function updateItem(id, payload, { signal } = {}) {
  return apiRequest(`/items/${encodeURIComponent(id)}`, { method: 'PUT', body: payload, signal });
}

export async function deleteItem(id, { signal } = {}) {
  return apiRequest(`/items/${encodeURIComponent(id)}`, { method: 'DELETE', signal });
}

