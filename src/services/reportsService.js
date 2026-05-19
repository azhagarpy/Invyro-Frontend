import { apiRequest } from './apiClient';

export async function getDashboardSummary({ signal } = {}) {
  // Expected: { revenueTotal, outstandingCount, activeBuyersCount, ... }
  return apiRequest('/reports/summary', { signal });
}

export async function getRecentActivity({ signal } = {}) {
  // Expected: { recentInvoices: [...], recentBuyers: [...] }
  return apiRequest('/reports/recent', { signal });
}

