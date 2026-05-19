import React, { useMemo, useState } from 'react';
import EmptyState from '../components/common/EmptyState';
import MetricCard from '../components/common/MetricCard';
import PageHeader from '../components/common/PageHeader';
import ResponsiveDataView from '../components/common/ResponsiveDataView';
import { api } from '../services/api';
import { downloadCsv, formatCurrency, formatDate } from '../utils/export';
import { useResource } from '../hooks/useResource';

export default function Payments() {
  const [invoiceId, setInvoiceId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');

  const params = useMemo(() => ({
    invoiceId,
    from,
    to,
    search,
  }), [from, invoiceId, search, to]);

  const paymentsResource = useResource(() => api.listPayments(params), [params]);
  const invoicesResource = useResource(() => api.listInvoices({ pageSize: 500 }), []);

  const payments = useMemo(() => paymentsResource.data ?? [], [paymentsResource.data]);
  const invoices = useMemo(() => invoicesResource.data ?? [], [invoicesResource.data]);

  const totals = useMemo(() => {
    const received = payments.filter((payment) => String(payment.direction).toLowerCase() === 'received').reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
    const paidOut = payments.filter((payment) => String(payment.direction).toLowerCase() === 'paid').reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
    const uniqueInvoices = new Set(payments.map((payment) => payment.invoiceId)).size;
    return { received, paidOut, uniqueInvoices };
  }, [payments]);

  const refresh = async () => {
    const result = await api.listPayments(params);
    paymentsResource.setData(result);
  };

  const exportRows = payments.map((payment) => ({
    invoiceNumber: payment.invoiceNumber,
    buyerCompany: payment.buyerCompany,
    paymentDate: payment.paymentDate,
    paymentMethod: payment.paymentMethod,
    direction: payment.direction,
    amount: payment.amount,
    referenceId: payment.referenceId,
    note: payment.note,
  }));

  const columns = [
    { key: 'invoiceNumber', label: 'Invoice' },
    { key: 'paymentDate', label: 'Date' },
    { key: 'buyerCompany', label: 'Customer' },
    { key: 'paymentMethod', label: 'Method' },
    { key: 'direction', label: 'Type' },
    { key: 'amount', label: 'Amount', className: 'text-right' },
    { key: 'referenceId', label: 'Reference' },
  ];

  return (
    <div className="space-y-6 py-4 lg:py-6">
      <PageHeader
        breadcrumb="Billing"
        title="Payment Records"
        description="Track received and issued payments with invoice and date filters."
        actions={
          <button onClick={() => downloadCsv('payment-records.csv', exportRows)} className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-primary shadow-sm transition-colors hover:bg-gray-50">
            Export CSV
          </button>
        }
      />

      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-4">
        <MetricCard label="Received" value={paymentsResource.loading ? '...' : formatCurrency(totals.received)} helper="Money collected from buyers" icon="payments" tone="accent" />
        <MetricCard label="Paid Out" value={paymentsResource.loading ? '...' : formatCurrency(totals.paidOut)} helper="Money issued from the ledger" icon="request_quote" tone="warning" />
        <MetricCard label="Invoices Touched" value={paymentsResource.loading ? '...' : totals.uniqueInvoices} helper="Unique invoices with activity" icon="receipt_long" tone="success" />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm lg:flex-row lg:items-end">
        <label className="space-y-2 lg:w-72">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Invoice</span>
          <select value={invoiceId} onChange={(event) => setInvoiceId(event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15">
            <option value="">All invoices</option>
            {invoices.map((invoice) => (
              <option key={invoice.id} value={invoice.id}>
                {invoice.invoiceNumber} - {invoice.buyerCompany}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-2 lg:w-48">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">From</span>
          <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
        </label>
        <label className="space-y-2 lg:w-48">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">To</span>
          <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
        </label>
        <label className="flex-1 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Search</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search method, invoice, or buyer" className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
        </label>
        <button
          onClick={() => {
            setInvoiceId('');
            setFrom('');
            setTo('');
            setSearch('');
          }}
          className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50"
        >
          Clear Filters
        </button>
      </div>

      {paymentsResource.error ? (
        <EmptyState
          title="Payment data is unavailable"
          description={paymentsResource.error}
          action={
            <button onClick={refresh} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white">
              Retry
            </button>
          }
        />
      ) : (
        <ResponsiveDataView
          title="Payment Ledger"
          description="All payment records linked to invoices."
          columns={columns}
          rows={payments}
          loading={paymentsResource.loading}
          onRetry={refresh}
          emptyTitle="No payments yet"
          emptyDescription="Record a payment from an invoice to start building history."
          renderRow={(rows) =>
            rows.map((payment) => (
              <tr key={payment.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-mono text-sm text-primary">{payment.invoiceNumber}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{formatDate(payment.paymentDate)}</td>
                <td className="px-6 py-4">
                  <div className="font-semibold text-primary">{payment.buyerCompany || payment.buyerName}</div>
                  <div className="text-xs text-gray-500">{payment.note || '-'}</div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-600 capitalize">{payment.paymentMethod}</td>
                <td className="px-6 py-4 text-sm text-gray-600 capitalize">{payment.direction}</td>
                <td className="px-6 py-4 text-right text-sm font-black text-primary">{formatCurrency(payment.amount)}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{payment.referenceId || '-'}</td>
              </tr>
            ))
          }
          renderMobileRow={(rows) =>
            rows.map((payment) => (
              <article key={payment.id} className="rounded-2xl border border-border bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-sm font-bold text-primary">{payment.invoiceNumber}</div>
                    <div className="mt-1 text-sm font-semibold text-primary">{payment.buyerCompany || payment.buyerName}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black text-primary">{formatCurrency(payment.amount)}</div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">{payment.paymentMethod}</div>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-gray-50 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Date</div>
                    <div className="mt-1 font-semibold text-primary">{formatDate(payment.paymentDate)}</div>
                  </div>
                  <div className="rounded-xl bg-gray-50 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Type</div>
                    <div className="mt-1 font-semibold text-primary capitalize">{payment.direction}</div>
                  </div>
                </div>
              </article>
            ))
          }
          footer={
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
              <span>{payments.length} payment records shown</span>
              <span>Synced from SQLite</span>
            </div>
          }
        />
      )}
    </div>
  );
}
