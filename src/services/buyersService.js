import { apiRequest, normalizeListResponse } from './apiClient';

export async function listBuyers({ q, city, status, page = 1, pageSize = 10, signal } = {}) {
  const raw = await apiRequest('/buyers', {
    query: { q, city, status, page, pageSize },
    signal,
  });
  return normalizeListResponse(raw);
}

export async function createBuyer(payload, { signal } = {}) {
  return apiRequest('/buyers', { method: 'POST', body: payload, signal });
}

export async function updateBuyer(id, payload, { signal } = {}) {
  return apiRequest(`/buyers/${encodeURIComponent(id)}`, { method: 'PUT', body: payload, signal });
}

export async function deleteBuyer(id, { signal } = {}) {
  return apiRequest(`/buyers/${encodeURIComponent(id)}`, { method: 'DELETE', signal });
}

