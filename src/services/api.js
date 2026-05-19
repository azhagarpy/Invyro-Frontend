import { apiBlobRequest, apiRequest, buildApiUrl, clearAuthToken, getAuthToken, setAuthToken } from './apiClient';

export { clearAuthToken, getAuthToken, setAuthToken };

export const api = {
  request: apiRequest,
  health: () => apiRequest('/health'),
  authLogin: (username, password) => apiRequest('/auth/login', { method: 'POST', body: { username, password } }),
  authMe: () => apiRequest('/auth/me'),
  dashboard: () => apiRequest('/dashboard'),
  reports: () => apiRequest('/reports'),
  listInvoicePrefixes: () => apiRequest('/invoice-prefixes'),
  createInvoicePrefix: (data) => apiRequest('/invoice-prefixes', { method: 'POST', body: data }),
  listBankDetails: () => apiRequest('/bank-details'),
  createBankDetails: (data) => apiRequest('/bank-details', { method: 'POST', body: data }),
  updateBankDetails: (id, data) => apiRequest(`/bank-details/${id}`, { method: 'PUT', body: data }),
  listPayments: (params = {}) => apiRequest('/payments', { query: params }),
  recordInvoicePayment: (id, data) => apiRequest(`/invoices/${id}/payments`, { method: 'POST', body: data }),
  invoicePdfUrl: (id) => buildApiUrl(`/invoices/${id}/pdf`),
  companyProfile: () => apiRequest('/company-profile'),
  updateCompanyProfile: (data) => apiRequest('/company-profile', { method: 'PUT', body: data }),
  lookupGstin: (gstin) => apiRequest(`/gstin/lookup/${encodeURIComponent(gstin)}`),
  gstTreatmentTypes: () => apiRequest('/gst-treatment-types'),
  supervisors: () => apiRequest('/supervisors'),
  createSupervisor: (data) => apiRequest('/supervisors', { method: 'POST', body: data }),
  updateSupervisor: (id, data) => apiRequest(`/supervisors/${id}`, { method: 'PUT', body: data }),
  deleteSupervisor: (id) => apiRequest(`/supervisors/${id}`, { method: 'DELETE' }),
  activityLogs: (params = {}) => apiRequest('/activity-logs', { query: params }),
  getInvoice: (id) => apiRequest(`/invoices/${id}`),
  getInvoicePdfBlob: (id, params = {}) => apiBlobRequest(`/invoices/${id}/pdf`, { query: params }),
  listInvoices: (params = {}) => apiRequest('/invoices', { query: params }),
  validateInvoiceEInvoice: (id) => apiRequest(`/invoices/${id}/validate-einvoice`, { method: 'POST' }),
  generateInvoiceEInvoice: (id) => apiRequest(`/invoices/${id}/generate-einvoice`, { method: 'POST' }),
  cancelInvoiceEInvoice: (id, data) => apiRequest(`/invoices/${id}/cancel-einvoice`, { method: 'POST', body: data }),
  getEInvoiceByIrn: (irn) => apiRequest(`/einvoice/irn/${encodeURIComponent(irn)}`),
  createInvoice: (data) => apiRequest('/invoices', { method: 'POST', body: data }),
  updateInvoice: (id, data) => apiRequest(`/invoices/${id}`, { method: 'PUT', body: data }),
  deleteInvoice: (id) => apiRequest(`/invoices/${id}`, { method: 'DELETE' }),
  listBuyers: (params = {}) => apiRequest('/buyers', { query: params }),
  createBuyer: (data) => apiRequest('/buyers', { method: 'POST', body: data }),
  updateBuyer: (id, data) => apiRequest(`/buyers/${id}`, { method: 'PUT', body: data }),
  deleteBuyer: (id) => apiRequest(`/buyers/${id}`, { method: 'DELETE' }),
  listItems: (params = {}) => apiRequest('/items', { query: params }),
  listHsnSacCodes: (params = {}) => apiRequest('/hsn-sac-codes', { query: params }),
  listInvoiceTerms: (params = {}) => apiRequest('/invoice-terms', { query: params }),
  createInvoiceTerm: (data) => apiRequest('/invoice-terms', { method: 'POST', body: data }),
  updateInvoiceTerm: (id, data) => apiRequest(`/invoice-terms/${id}`, { method: 'PUT', body: data }),
  deleteInvoiceTerm: (id) => apiRequest(`/invoice-terms/${id}`, { method: 'DELETE' }),
  listSignatureImages: (params = {}) => apiRequest('/signature-images', { query: params }),
  createSignatureImage: (data) => apiRequest('/signature-images', { method: 'POST', body: data }),
  deleteSignatureImage: (id) => apiRequest(`/signature-images/${id}`, { method: 'DELETE' }),
  createItem: (data) => apiRequest('/items', { method: 'POST', body: data }),
  updateItem: (id, data) => apiRequest(`/items/${id}`, { method: 'PUT', body: data }),
  deleteItem: (id) => apiRequest(`/items/${id}`, { method: 'DELETE' }),
  logoutLocal: () => clearAuthToken(),
  setToken: setAuthToken,
  getToken: getAuthToken,
};

export function buildQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, value);
    }
  });
  return search.toString();
}
