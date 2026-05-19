import React from 'react';
import MetricCard from '../components/common/MetricCard';
import EmptyState from '../components/common/EmptyState';
import PageHeader from '../components/common/PageHeader';
import { api } from '../services/api';
import { downloadCsv, formatCurrency } from '../utils/export';
import { useResource } from '../hooks/useResource';

export default function Reports() {
  const { data, loading, error, setData } = useResource(() => api.reports(), []);

  const refresh = async () => {
    const result = await api.reports();
    setData(result);
  };

  const revenue = data?.revenueByMonth || [];
  const categories = data?.salesByCategory || [];
  const lowStock = data?.lowStockItems || [];
  const invoiceStatus = data?.invoiceStatus || [];
  const activitySummary = data?.activitySummary || [];
  const paymentByMethod = data?.paymentByMethod || [];
  const paymentByMonth = data?.paymentByMonth || [];
  const recentPayments = data?.recentPayments || [];

  return (
    <div className="space-y-6 py-4 lg:py-6">
      <PageHeader
        breadcrumb="Reports"
        title="Intelligence Overview"
        description="Performance trends, category mix, and inventory health in one responsive view."
        actions={
          <>
            <button
              onClick={() => downloadCsv('reports-summary.csv', invoiceStatus.map((row) => ({ status: row.status, count: row.count, total: row.total })))}
              className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-primary shadow-sm transition-colors hover:bg-gray-50"
            >
              Export CSV
            </button>
            <button onClick={() => window.print()} className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-black/10 transition-transform hover:scale-[1.01]">
              Print / PDF
            </button>
          </>
        }
      />

      {error ? (
        <EmptyState
          title="Reports are unavailable"
          description={error}
          action={
            <button onClick={refresh} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white">
              Retry
            </button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Revenue Months" value={loading ? '...' : revenue.length} helper="Months with invoice activity" icon="trending_up" tone="accent" />
            <MetricCard label="Categories" value={loading ? '...' : categories.length} helper="Product/service groups" icon="category" tone="neutral" />
            <MetricCard label="Low Stock Items" value={loading ? '...' : lowStock.length} helper="Items needing restock" icon="inventory_2" tone="danger" />
            <MetricCard label="Payment States" value={loading ? '...' : invoiceStatus.length} helper="Paid, unpaid, and partial" icon="receipt_long" tone="success" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
              <h2 className="text-lg font-bold text-primary">Revenue by Month</h2>
              <div className="mt-6 flex h-56 items-end gap-3 overflow-x-auto pb-3">
                {(revenue.length ? revenue : Array.from({ length: 6 }, (_, index) => ({ month: `${index + 1}`, total: (index + 1) * 100000 }))).map((entry) => {
                  const total = Number(entry.total || 0);
                  const height = Math.max(24, Math.min(100, (total / 250000) * 100));
                  return (
                    <div key={entry.month} className="flex min-w-[56px] flex-1 flex-col items-center justify-end gap-2">
                      <div className="w-full rounded-t-2xl bg-primary/90" style={{ height: `${height}%` }} />
                      <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">{entry.month}</div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
              <h2 className="text-lg font-bold text-primary">Sales by Category</h2>
              <div className="mt-6 space-y-3">
                {(categories.length ? categories : [{ label: 'Services', total: 65 }, { label: 'Products', total: 20 }, { label: 'Consulting', total: 15 }]).map((entry) => (
                  <div key={entry.label} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-600">{entry.label}</span>
                      <span className="font-bold text-primary">{formatCurrency(entry.total)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                      <div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.min(100, Number(entry.total || 0) / 2)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
              <h2 className="text-lg font-bold text-primary">Invoice Status</h2>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {(invoiceStatus.length ? invoiceStatus : []).map((row) => (
                  <div key={row.status} className="rounded-2xl border border-border bg-gray-50 p-4">
                    <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">{row.status}</div>
                    <div className="mt-2 text-2xl font-black text-primary">{row.count}</div>
                    <div className="text-sm font-semibold text-gray-600">{formatCurrency(row.total)}</div>
                  </div>
                ))}
                {!invoiceStatus.length ? <div className="text-sm text-gray-500">No status data available yet.</div> : null}
              </div>
            </section>

            <section className="rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
              <h2 className="text-lg font-bold text-primary">Payments by Method</h2>
              <div className="mt-6 space-y-3">
                {(paymentByMethod.length ? paymentByMethod : []).map((entry) => (
                  <div key={entry.method} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-600 capitalize">{entry.method}</span>
                      <span className="font-bold text-primary">{formatCurrency(entry.total)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Number(entry.total || 0) / 1000)}%` }} />
                    </div>
                  </div>
                ))}
                {!paymentByMethod.length ? <div className="text-sm text-gray-500">No payment method data yet.</div> : null}
              </div>
            </section>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
              <h2 className="text-lg font-bold text-primary">Monthly Collections</h2>
              <div className="mt-6 flex h-56 items-end gap-3 overflow-x-auto pb-3">
                {(paymentByMonth.length ? paymentByMonth : []).map((entry) => {
                  const total = Number(entry.total || 0);
                  const height = Math.max(24, Math.min(100, (total / 250000) * 100));
                  return (
                    <div key={entry.month} className="flex min-w-[56px] flex-1 flex-col items-center justify-end gap-2">
                      <div className="w-full rounded-t-2xl bg-primary/90" style={{ height: `${height}%` }} />
                      <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">{entry.month}</div>
                    </div>
                  );
                })}
                {!paymentByMonth.length ? <div className="text-sm text-gray-500">No payment trends yet.</div> : null}
              </div>
            </section>

            <section className="rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
              <h2 className="text-lg font-bold text-primary">Low Stock Items</h2>
              <div className="mt-6 space-y-3">
                {(lowStock.length ? lowStock : []).map((item) => (
                  <div key={item.name} className="flex items-center justify-between rounded-2xl border border-border bg-gray-50 px-4 py-3">
                    <div>
                      <div className="font-semibold text-primary">{item.name}</div>
                      <div className="text-xs text-gray-500">Stock {item.stock} | Sale {formatCurrency(item.salePrice)}</div>
                    </div>
                    <div className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
                      {item.status}
                    </div>
                  </div>
                ))}
                {!lowStock.length ? <div className="text-sm text-gray-500">No low-stock items found.</div> : null}
              </div>
            </section>
          </div>

          <section className="rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
            <h2 className="text-lg font-bold text-primary">Recent Payments</h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {(recentPayments.length ? recentPayments : []).map((payment) => (
                <div key={payment.id} className="rounded-2xl border border-border bg-gray-50 p-4">
                  <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">{payment.invoiceNumber}</div>
                  <div className="mt-2 text-2xl font-black text-primary">{formatCurrency(payment.amount)}</div>
                  <div className="text-sm font-semibold text-gray-600 capitalize">{payment.paymentMethod}</div>
                </div>
              ))}
              {!recentPayments.length ? <div className="text-sm text-gray-500">No payment activity yet.</div> : null}
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
            <h2 className="text-lg font-bold text-primary">Activity Summary</h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {(activitySummary.length ? activitySummary : []).map((entry) => (
                <div key={entry.action} className="rounded-2xl border border-border bg-gray-50 p-4">
                  <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">{entry.action}</div>
                  <div className="mt-2 text-2xl font-black text-primary">{entry.count}</div>
                </div>
              ))}
              {!activitySummary.length ? <div className="text-sm text-gray-500">No activity data yet.</div> : null}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
