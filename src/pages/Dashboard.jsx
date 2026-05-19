import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AddItemModal from '../components/ui/AddItemModal';
import AddPartyModal from '../components/ui/AddPartyModal';
import EmptyState from '../components/common/EmptyState';
import MetricCard from '../components/common/MetricCard';
import PageHeader from '../components/common/PageHeader';
import ResponsiveDataView from '../components/common/ResponsiveDataView';
import { api } from '../services/api';
import { formatCurrency, formatDate } from '../utils/export';
import { useResource } from '../hooks/useResource';

function statusTone(status) {
  switch (String(status || '').toLowerCase()) {
    case 'paid':
      return 'success';
    case 'partially paid':
      return 'warning';
    case 'unpaid':
      return 'danger';
    default:
      return 'neutral';
  }
}

export default function Dashboard() {
  const [partyModalOpen, setPartyModalOpen] = useState(false);
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const { data, loading, error, setData } = useResource(() => api.dashboard(), []);

  const metrics = data?.metrics || {};
  const recentInvoices = data?.recentInvoices || [];
  const recentPayments = data?.recentPayments || [];
  const paymentSummary = data?.paymentSummary || {};

  const refresh = async () => {
    const result = await api.dashboard();
    setData(result);
  };

  const recentColumns = [
    { key: 'invoiceNumber', label: 'Invoice' },
    { key: 'buyerName', label: 'Buyer' },
    { key: 'invoiceDate', label: 'Date' },
    { key: 'totalAmount', label: 'Amount', className: 'text-right' },
    { key: 'paymentStatus', label: 'Status' },
  ];

  const actionButtons = (
    <>
      <button onClick={() => setPartyModalOpen(true)} className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-primary shadow-sm transition-colors hover:bg-gray-50">
        Add Buyer
      </button>
      <button onClick={() => setItemModalOpen(true)} className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-primary shadow-sm transition-colors hover:bg-gray-50">
        Add Item
      </button>
      <Link to="/invoice/new" className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-black/10 transition-transform hover:scale-[1.01]">
        Create Invoice
      </Link>
    </>
  );

  return (
    <div className="space-y-6 py-4 lg:py-6">
      <PageHeader
        breadcrumb="Overview"
        title="Financial Oversight"
        description="Live business activity, receivables, and recent invoicing all in one place."
        actions={actionButtons}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Collected" value={loading ? 'Loading...' : formatCurrency(metrics.revenue || 0)} helper="Received against invoices" icon="payments" tone="accent" />
        <MetricCard label="Outstanding Invoices" value={loading ? '...' : metrics.outstandingInvoices ?? 0} helper="Invoices requiring follow-up" icon="schedule" tone="warning" />
        <MetricCard label="Active Buyers" value={loading ? '...' : metrics.activeBuyers ?? 0} helper="Commercial accounts in the directory" icon="groups" tone="neutral" />
        <MetricCard label="Low Stock Items" value={loading ? '...' : metrics.lowStockItems ?? 0} helper="Items below restock threshold" icon="inventory_2" tone="danger" />
      </div>

      {error ? (
        <EmptyState
          title="Dashboard data is unavailable"
          description={error}
          action={
            <button onClick={refresh} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white">
              Retry
            </button>
          }
        />
      ) : (
        <ResponsiveDataView
          title="Recent Invoices"
          description="The latest invoices from the backend database."
          columns={recentColumns}
          rows={recentInvoices}
          loading={loading}
          onRetry={refresh}
          emptyTitle="No invoices yet"
          emptyDescription="Create your first invoice to start tracking revenue."
          renderRow={(rows) =>
            rows.map((invoice) => (
              <tr key={invoice.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-mono text-sm text-primary">{invoice.invoiceNumber}</td>
                <td className="px-6 py-4">
                  <div className="font-semibold text-primary">{invoice.buyerCompany}</div>
                  <div className="text-xs text-gray-500">{invoice.buyerName}</div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">{formatDate(invoice.invoiceDate)}</td>
                <td className="px-6 py-4 text-right text-sm font-black text-primary">{formatCurrency(invoice.totalAmount)}</td>
                <td className="px-6 py-4">
                  <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold capitalize ${statusTone(invoice.paymentStatus) === 'success' ? 'border-green-200 bg-green-50 text-green-700' : statusTone(invoice.paymentStatus) === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-700' : statusTone(invoice.paymentStatus) === 'danger' ? 'border-red-200 bg-red-50 text-red-700' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                    {invoice.paymentStatus || invoice.status}
                  </span>
                </td>
              </tr>
            ))
          }
          renderMobileRow={(rows) =>
            rows.map((invoice) => (
              <article key={invoice.id} className="rounded-2xl border border-border bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-sm font-bold text-primary">{invoice.invoiceNumber}</div>
                    <div className="mt-1 text-sm font-semibold text-primary">{invoice.buyerCompany}</div>
                    <div className="text-xs text-gray-500">{invoice.buyerName}</div>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${statusTone(invoice.paymentStatus) === 'success' ? 'border-green-200 bg-green-50 text-green-700' : statusTone(invoice.paymentStatus) === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-700' : statusTone(invoice.paymentStatus) === 'danger' ? 'border-red-200 bg-red-50 text-red-700' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                    {invoice.paymentStatus || invoice.status}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-gray-50 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Date</div>
                    <div className="mt-1 font-semibold text-primary">{formatDate(invoice.invoiceDate)}</div>
                  </div>
                  <div className="rounded-xl bg-gray-50 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Amount</div>
                    <div className="mt-1 font-black text-primary">{formatCurrency(invoice.totalAmount)}</div>
                  </div>
                </div>
              </article>
            ))
          }
          footer={
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">Loaded from the SQLite backend</p>
              <Link to="/invoices" className="text-sm font-bold text-primary underline-offset-4 hover:underline">
                View all invoices
              </Link>
            </div>
          }
        />
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
          <h2 className="text-lg font-bold text-primary">Payment Mix</h2>
          <div className="mt-6 space-y-4">
            {(paymentSummary.statuses?.length ? paymentSummary.statuses : []).map((entry) => {
              const width = Math.max(8, Math.min(100, Number(entry.total || 0) / 1000));
              return (
                <div key={entry.status} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-600 capitalize">{entry.status}</span>
                    <span className="font-bold text-primary">{formatCurrency(entry.total || 0)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${width}%` }} />
                  </div>
                </div>
              );
            })}
            {!paymentSummary.statuses?.length ? <div className="text-sm text-gray-500">No payment records yet.</div> : null}
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
          <h2 className="text-lg font-bold text-primary">Recent Payments</h2>
          <div className="mt-6 space-y-3">
            {(recentPayments.length ? recentPayments : []).map((payment) => (
              <div key={payment.id} className="flex items-center justify-between rounded-2xl border border-border bg-gray-50 px-4 py-3">
                <div>
                  <div className="font-semibold text-primary">{payment.invoiceNumber}</div>
                  <div className="text-xs text-gray-500">{payment.buyerCompany || payment.buyerName} • {payment.paymentMethod}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-primary">{formatCurrency(payment.amount)}</div>
                  <div className="text-xs text-gray-500 capitalize">{payment.direction}</div>
                </div>
              </div>
            ))}
            {!recentPayments.length ? <div className="text-sm text-gray-500">No recent payments yet.</div> : null}
          </div>
        </section>
      </div>

      <AddPartyModal
        isOpen={partyModalOpen}
        onClose={() => setPartyModalOpen(false)}
        onSave={async (payload) => {
          await api.createBuyer(payload);
          await refresh();
        }}
      />
      <AddItemModal
        isOpen={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        onSave={async (payload) => {
          await api.createItem(payload);
          await refresh();
        }}
      />
    </div>
  );
}
