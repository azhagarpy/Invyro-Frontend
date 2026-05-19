import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/common/EmptyState';
import MetricCard from '../components/common/MetricCard';
import PageHeader from '../components/common/PageHeader';
import ResponsiveDataView from '../components/common/ResponsiveDataView';
import IconActionButton from '../components/common/IconActionButton';
import InvoicePdfPreviewModal from '../components/ui/InvoicePdfPreviewModal';
import { api } from '../services/api';
import { ApiError } from '../services/apiClient';
import { downloadCsv, formatCurrency, formatDate } from '../utils/export';
import { useResource } from '../hooks/useResource';

function paymentTone(status) {
  switch (String(status || '').toLowerCase()) {
    case 'paid':
      return 'success';
    case 'partially paid':
      return 'warning';
    case 'unpaid':
      return 'danger';
    case 'pending':
      return 'warning';
    case 'overdue':
      return 'danger';
    default:
      return 'neutral';
  }
}

function eInvoiceTone(status) {
  switch (String(status || '').toLowerCase()) {
    case 'generated':
    case 'verified':
      return 'success';
    case 'generation_failed':
    case 'invalid':
      return 'danger';
    default:
      return 'warning';
  }
}

function toneClasses(tone) {
  if (tone === 'success') return 'border-green-200 bg-green-50 text-green-700';
  if (tone === 'warning') return 'border-amber-200 bg-amber-50 text-amber-700';
  if (tone === 'danger') return 'border-red-200 bg-red-50 text-red-700';
  return 'border-gray-200 bg-gray-50 text-gray-700';
}

function formatJsonBlock(value) {
  if (!value) return '';
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function ValidationWarningsModal({ result, generating, onGenerate, onClose }) {
  const [qrImage, setQrImage] = useState('');

  useEffect(() => {
    let alive = true;
    const signedQr = String(
      result?.response?.qrCode
        || result?.response?.raw?.SignedQRCode
        || result?.response?.data?.SignedQRCode
        || '',
    );
    if (!signedQr) {
      setQrImage('');
      return () => { alive = false; };
    }
    (async () => {
      try {
        const module = await import('qrcode');
        const QRCode = module?.default || module;
        const dataUrl = QRCode?.toDataURL ? await QRCode.toDataURL(signedQr, { margin: 1, width: 260, errorCorrectionLevel: 'M' }) : '';
        if (alive) setQrImage(dataUrl || '');
      } catch {
        if (alive) setQrImage('');
      }
    })();
    return () => { alive = false; };
  }, [result?.response]);

  if (!result) return null;

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-[28px] border border-white/60 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gray-500">E-invoice validation</p>
            <h2 className="text-2xl font-black tracking-tight text-primary">{result.invoiceNumber}</h2>
          </div>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <div className="space-y-4 px-6 py-6">
          <div className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] ${toneClasses(eInvoiceTone(result.status))}`}>
            {result.status}
          </div>
          {result?.meta?.irn ? (
            <div className="grid gap-4 rounded-2xl border border-border bg-surface-container-lowest p-4 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">IRN</div>
                <div className="mt-2 break-all font-mono text-sm font-black text-primary">{result.meta.irn}</div>
                {result.meta.ackNo ? <div className="mt-2 text-xs font-semibold text-gray-600">AckNo: <span className="font-mono">{result.meta.ackNo}</span></div> : null}
                {result.meta.ackDate ? <div className="mt-1 text-xs font-semibold text-gray-600">AckDt: <span className="font-mono">{result.meta.ackDate}</span></div> : null}
              </div>
              {qrImage ? (
                <div className="rounded-2xl border border-border bg-white p-3 shadow-sm">
                  <img src={qrImage} alt="E-Invoice QR Code" className="h-28 w-28 object-contain" />
                </div>
              ) : null}
            </div>
          ) : null}
          {result.status === 'verified' ? (
            <div className="rounded-2xl border border-green-200 bg-green-50 px-4 py-4 text-sm font-medium text-green-700">
              This invoice matches the required e-invoice structure and is ready to be sent to the IRP API.
            </div>
          ) : null}
          {result.status === 'generated' ? (
            <div className="rounded-2xl border border-green-200 bg-green-50 px-4 py-4 text-sm font-medium text-green-700">
              The e-invoice API accepted this payload. Review the request and response JSON below.
            </div>
          ) : null}
          {result.error ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-4 text-sm font-medium text-red-700">
              {result.error}
            </div>
          ) : null}
          {result.warnings?.length ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-bold text-amber-800">Warnings to fix before e-invoice generation</p>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-amber-900">
                {result.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {result.payload ? (
            <div className="rounded-2xl border border-border bg-slate-950 p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-white">Generated JSON payload</p>
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-300">INV-01 JSON</span>
              </div>
              <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words text-xs text-slate-100">{formatJsonBlock(result.payload)}</pre>
            </div>
          ) : null}
          {result.response ? (
            <div className="rounded-2xl border border-border bg-slate-950 p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-white">API response</p>
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-300">IRP Response</span>
              </div>
              <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words text-xs text-slate-100">{formatJsonBlock(result.response)}</pre>
            </div>
          ) : null}
        </div>
        <div className="flex flex-col gap-3 border-t border-border px-6 py-4 lg:flex-row lg:items-center lg:justify-end">
          {result.status === 'verified' && result.payload && !result.warnings?.length ? (
            <button type="button" onClick={onGenerate} disabled={generating} className="rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white disabled:opacity-70">
              {generating ? 'Generating...' : 'Generate E-Invoice'}
            </button>
          ) : null}
          <button type="button" onClick={onClose} className="rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function PaymentModal({ invoice, onClose, onSaved }) {
  const [amount, setAmount] = useState(invoice?.balanceDue || 0);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [direction, setDirection] = useState('received');
  const [referenceId, setReferenceId] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setAmount(invoice?.balanceDue || 0);
    setPaymentMethod('cash');
    setDirection('received');
    setReferenceId('');
    setNote('');
    setError('');
  }, [invoice]);

  if (!invoice) return null;

  const balanceDue = Number(invoice.balanceDue || 0);
  const overPayment = direction === 'received' && Number(amount || 0) > balanceDue;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (overPayment && !window.confirm('This payment is more than the remaining balance. Continue?')) {
        setSaving(false);
        return;
      }
      await api.recordInvoicePayment(invoice.id, {
        amount: Number(amount || 0),
        paymentMethod,
        direction,
        referenceId,
        note,
      });
      await onSaved();
      onClose();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Failed to record payment');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-lg overflow-hidden rounded-[28px] border border-white/60 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gray-500">Record payment</p>
            <h2 className="text-2xl font-black tracking-tight text-primary">{invoice.invoiceNumber}</h2>
          </div>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form id="payment-modal-form" className="dialog-form space-y-5 px-6 py-6" onSubmit={handleSubmit}>
        <div className="grid grid-cols-3 gap-3 rounded-2xl bg-surface-container-low p-4 text-sm">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Total</div>
            <div className="mt-1 font-bold text-primary">{formatCurrency(invoice.totalAmount)}</div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Paid</div>
            <div className="mt-1 font-bold text-primary">{formatCurrency(invoice.paidAmount)}</div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Balance</div>
            <div className="mt-1 font-bold text-primary">{formatCurrency(invoice.balanceDue)}</div>
          </div>
        </div>

        {overPayment ? (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            This payment exceeds the remaining balance by {formatCurrency(Number(amount || 0) - balanceDue)}.
          </div>
        ) : null}

        {error ? <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div> : null}

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Amount</span>
              <input type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} className="w-full rounded-2xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
            </label>
            <label className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Payment Method</span>
              <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)} className="w-full rounded-2xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15">
                {['cash', 'upi', 'bank transfer', 'card', 'cheque', 'other'].map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Paid / Received</span>
              <select value={direction} onChange={(event) => setDirection(event.target.value)} className="w-full rounded-2xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15">
                <option value="received">Received</option>
                <option value="paid">Paid</option>
              </select>
            </label>
            <label className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Reference ID</span>
              <input value={referenceId} onChange={(event) => setReferenceId(event.target.value)} className="w-full rounded-2xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
            </label>
          </div>
          <label className="block space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Note</span>
            <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} className="w-full rounded-2xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
          </label>
        </div>
        <div className="flex flex-col gap-3 border-t border-border pt-4 lg:flex-row lg:items-center lg:justify-end">
          <button type="button" onClick={onClose} className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-primary">
            Cancel
          </button>
          <button type="submit" form="payment-modal-form" disabled={saving} className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white disabled:opacity-70">
            {saving ? 'Saving...' : 'Save Payment'}
          </button>
        </div>
        </form>
      </div>
    </div>
  );
}

export default function Invoices() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');
  const [paymentInvoice, setPaymentInvoice] = useState(null);
  const [pdfInvoice, setPdfInvoice] = useState(null);
  const [validatingInvoiceId, setValidatingInvoiceId] = useState(null);
  const [generatingInvoiceId, setGeneratingInvoiceId] = useState(null);
  const [validationResult, setValidationResult] = useState(null);
  const [actionError, setActionError] = useState('');

  const params = useMemo(() => ({
    search,
    status,
    sortBy: 'date',
    sortOrder,
  }), [search, sortOrder, status]);

  const { data, loading, error, setData } = useResource(() => api.listInvoices(params), [params]);
  const invoices = useMemo(() => data ?? [], [data]);

  const totals = useMemo(() => {
    const receivables = invoices.reduce((sum, invoice) => sum + Number(invoice.balanceDue || 0), 0);
    const unpaid = invoices.filter((invoice) => String(invoice.paymentStatus).toLowerCase() === 'unpaid').reduce((sum, invoice) => sum + Number(invoice.totalAmount || 0), 0);
    const partial = invoices.filter((invoice) => String(invoice.paymentStatus).toLowerCase() === 'partially paid').reduce((sum, invoice) => sum + Number(invoice.balanceDue || 0), 0);
    const settled = invoices.filter((invoice) => String(invoice.paymentStatus).toLowerCase() === 'paid').reduce((sum, invoice) => sum + Number(invoice.totalAmount || 0), 0);
    return { receivables, unpaid, partial, settled };
  }, [invoices]);

  const refresh = async () => {
    const result = await api.listInvoices(params);
    setData(result);
  };

  const handleValidateInvoice = async (invoice) => {
    setValidatingInvoiceId(invoice.id);
    setActionError('');
    try {
      const existingStatus = String(invoice.eInvoiceStatus || '').toLowerCase();
      if ((existingStatus === 'generated' || existingStatus === 'cancelled') && (invoice.eInvoiceResponse || invoice.eInvoicePayload || invoice.eInvoiceIrn)) {
        setValidationResult({
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          status: invoice.eInvoiceStatus || 'generated',
          warnings: invoice.eInvoiceWarnings || [],
          payload: invoice.eInvoicePayload || null,
          response: invoice.eInvoiceResponse || null,
          meta: invoice.eInvoiceIrn ? {
            irn: invoice.eInvoiceIrn,
            ackNo: invoice.eInvoiceAckNo,
            ackDate: invoice.eInvoiceAckDt,
          } : null,
          error: '',
        });
        return;
      }
      const result = await api.validateInvoiceEInvoice(invoice.id);
      setData((current) => (current || []).map((entry) => (entry.id === invoice.id ? result.invoice : entry)));
      setValidationResult({
        invoiceId: invoice.id,
        invoiceNumber: result.invoice.invoiceNumber,
        status: result.status,
        warnings: result.warnings || [],
        payload: result.payload || null,
        response: result.invoice.eInvoiceResponse || null,
        error: '',
      });
    } catch (validationError) {
      setActionError(validationError instanceof Error ? validationError.message : 'Failed to validate invoice');
    } finally {
      setValidatingInvoiceId(null);
    }
  };

  const handleGenerateInvoice = async () => {
    if (!validationResult?.invoiceId) return;
    setGeneratingInvoiceId(validationResult.invoiceId);
    setActionError('');
    try {
      const result = await api.generateInvoiceEInvoice(validationResult.invoiceId);
      setData((current) => (current || []).map((entry) => (entry.id === validationResult.invoiceId ? result.invoice : entry)));
      setValidationResult((current) => ({
        ...(current || {}),
        invoiceId: validationResult.invoiceId,
        invoiceNumber: result.invoice.invoiceNumber,
        status: result.invoice.eInvoiceStatus || 'generated',
        warnings: result.invoice.eInvoiceWarnings || [],
        payload: result.payload || current?.payload || null,
        response: result.response || result.invoice.eInvoiceResponse || null,
        meta: result.meta || null,
        error: '',
      }));
    } catch (generationError) {
      const apiError = generationError instanceof ApiError ? generationError : null;
      const body = apiError?.body && typeof apiError.body === 'object' ? apiError.body : null;
      await refresh();
      setValidationResult((current) => ({
        ...(current || {}),
        status: 'generation_failed',
        payload: body?.payload || current?.payload || null,
        response: body?.response || null,
        error: generationError instanceof Error ? generationError.message : 'Failed to generate e-invoice',
      }));
      setActionError(generationError instanceof Error ? generationError.message : 'Failed to generate e-invoice');
    } finally {
      setGeneratingInvoiceId(null);
    }
  };

  const columns = [
    { key: 'invoiceNumber', label: 'Invoice' },
    { key: 'invoiceDate', label: 'Date' },
    { key: 'buyerCompany', label: 'Customer' },
    { key: 'status', label: 'Status' },
    { key: 'eInvoice', label: 'E-Invoice' },
    { key: 'totalAmount', label: 'Amount', className: 'text-right' },
    { key: 'recordPayment', label: 'Record Payment' },
    { key: 'download', label: 'Download' },
    { key: 'actions', label: 'Actions', className: 'text-right' },
  ];

  const exportRows = invoices.map((invoice) => ({
    invoiceNumber: invoice.invoiceNumber,
    invoiceDate: invoice.invoiceDate,
    buyerCompany: invoice.buyerCompany,
    buyerName: invoice.buyerName,
    paymentStatus: invoice.paymentStatus,
    totalAmount: invoice.totalAmount,
    paidAmount: invoice.paidAmount,
    balanceDue: invoice.balanceDue,
  }));

  return (
    <div className="space-y-6 py-4 lg:py-6">
      <PageHeader
        breadcrumb="Billing"
        title="Invoices"
        description="Filter, review, and manage invoices backed by SQLite."
        actions={
          <>
            <button onClick={() => downloadCsv('invoices.csv', exportRows)} className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-primary shadow-sm transition-colors hover:bg-gray-50">
              Export CSV
            </button>
            <Link to="/invoice/new" className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-black/10 transition-transform hover:scale-[1.01]">
              Create New Invoice
            </Link>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Receivables" value={loading ? '...' : formatCurrency(totals.receivables)} helper="All invoices in the current filter" icon="payments" tone="accent" />
        <MetricCard label="Unpaid" value={loading ? '...' : formatCurrency(totals.unpaid)} helper="Awaiting payment" icon="schedule" tone="warning" />
        <MetricCard label="Partial" value={loading ? '...' : formatCurrency(totals.partial)} helper="Partially collected" icon="payments" tone="danger" />
        <MetricCard label="Settled" value={loading ? '...' : formatCurrency(totals.settled)} helper="Paid invoices" icon="check_circle" tone="success" />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm lg:flex-row lg:items-end">
        <label className="flex-1 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Search</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search invoice, buyer, or amount" className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
        </label>
        <label className="space-y-2 lg:w-56">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15">
            <option value="">All payment states</option>
            <option value="paid">Paid</option>
            <option value="partially paid">Partially paid</option>
            <option value="unpaid">Unpaid</option>
          </select>
        </label>
        <label className="space-y-2 lg:w-40">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Sort</span>
          <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15">
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </label>
        <button
          onClick={() => {
            setSearch('');
            setStatus('');
            setSortOrder('desc');
          }}
          className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50"
        >
          Clear Filters
        </button>
      </div>

      {error ? (
        <EmptyState
          title="Invoice data is unavailable"
          description={error}
          action={
            <button onClick={refresh} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white">
              Retry
            </button>
          }
        />
      ) : (
        <>
          {actionError ? (
            <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {actionError}
            </div>
          ) : null}
          <ResponsiveDataView
            title="Invoice Records"
            description="Use the edit, validate, and delete actions to keep the ledger current."
            columns={columns}
            rows={invoices}
            loading={loading}
            onRetry={refresh}
            emptyTitle="No invoices found"
            emptyDescription="Try different filters or create a new invoice."
            renderRow={(rows) =>
              rows.map((invoice) => (
              <tr key={invoice.id}>
                <td className="px-6 py-4 font-mono text-sm text-gray-500">{invoice.invoiceNumber}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{formatDate(invoice.invoiceDate)}</td>
                <td className="px-6 py-4">
                  <div className="font-semibold text-primary truncate" title={invoice.buyerCompany || ''}>
                    {invoice.buyerCompany || '-'}
                    {invoice.buyerName ? <span className="font-normal text-gray-500">{` • ${invoice.buyerName}`}</span> : null}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold capitalize ${toneClasses(paymentTone(invoice.paymentStatus))}`}>
                    {invoice.paymentStatus || 'unpaid'}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex min-w-[170px] items-center justify-between gap-2">
                    <span className={`inline-flex w-fit rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] ${toneClasses(eInvoiceTone(invoice.eInvoiceStatus))}`} title={invoice.eInvoiceStatus || 'pending'}>
                      {invoice.eInvoiceStatus || 'pending'}
                    </span>
                    <IconActionButton
                      type="button"
                      icon="verified"
                      title={validatingInvoiceId === invoice.id ? 'Validating...' : 'Validate e-invoice'}
                      aria-label={`${validatingInvoiceId === invoice.id ? 'Validating' : 'Validate'} ${invoice.invoiceNumber}`}
                      onClick={() => handleValidateInvoice(invoice)}
                      disabled={validatingInvoiceId === invoice.id}
                      className="disabled:opacity-60"
                    />
                  </div>
                </td>
                <td className="px-6 py-4 text-right text-sm font-black text-primary">{formatCurrency(invoice.totalAmount)}</td>
                <td className="px-6 py-4">
                  <IconActionButton
                    type="button"
                    icon="payments"
                    title="Record payment"
                    aria-label={`Record payment for ${invoice.invoiceNumber}`}
                    onClick={() => setPaymentInvoice(invoice)}
                  />
                </td>
                <td className="px-6 py-4">
                  <IconActionButton
                    type="button"
                    icon="picture_as_pdf"
                    title="PDF preview"
                    aria-label={`Preview PDF for ${invoice.invoiceNumber}`}
                    onClick={() => setPdfInvoice(invoice)}
                  />
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <IconActionButton
                      as={Link}
                      to={`/invoice/new?edit=${invoice.id}`}
                      icon="edit"
                      title="Edit"
                      aria-label={`Edit ${invoice.invoiceNumber}`}
                    />
                    <IconActionButton
                      type="button"
                      icon="delete"
                      tone="danger"
                      title="Delete"
                      aria-label={`Delete ${invoice.invoiceNumber}`}
                      onClick={async () => {
                        if (window.confirm(`Delete ${invoice.invoiceNumber}?`)) {
                          await api.deleteInvoice(invoice.id);
                          await refresh();
                        }
                      }}
                    />
                  </div>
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
                  <span className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${toneClasses(paymentTone(invoice.paymentStatus))}`}>
                    {invoice.paymentStatus || 'unpaid'}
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
                <div className="mt-3 rounded-xl bg-gray-50 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">E-Invoice</div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${toneClasses(eInvoiceTone(invoice.eInvoiceStatus))}`}>
                      {invoice.eInvoiceStatus || 'pending'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleValidateInvoice(invoice)}
                      disabled={validatingInvoiceId === invoice.id}
                      className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-primary disabled:opacity-60"
                    >
                      {validatingInvoiceId === invoice.id ? 'Validating...' : 'Validate'}
                    </button>
                  </div>
                </div>
                <div className="mt-4 grid gap-2">
                  <button type="button" onClick={() => setPaymentInvoice(invoice)} className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-primary">
                    Record payment
                  </button>
                  <button type="button" onClick={() => setPdfInvoice(invoice)} className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-primary">
                    PDF Preview
                  </button>
                </div>
                <div className="mt-2 flex gap-2">
                  <Link to={`/invoice/new?edit=${invoice.id}`} className="flex-1 rounded-xl border border-border px-3 py-2 text-sm font-semibold text-primary">
                    Edit
                  </Link>
                  <button
                    onClick={async () => {
                      if (window.confirm(`Delete ${invoice.invoiceNumber}?`)) {
                        await api.deleteInvoice(invoice.id);
                        await refresh();
                      }
                    }}
                    className="flex-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))
          }
          footer={
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
              <span>{invoices.length} invoices shown</span>
              <span>Synced from SQLite</span>
            </div>
          }
          />
        </>
      )}

      <PaymentModal
        invoice={paymentInvoice}
        onClose={() => setPaymentInvoice(null)}
        onSaved={refresh}
      />
      <InvoicePdfPreviewModal
        isOpen={Boolean(pdfInvoice)}
        invoice={pdfInvoice}
        onClose={() => setPdfInvoice(null)}
      />
      <ValidationWarningsModal
        result={validationResult}
        generating={generatingInvoiceId === validationResult?.invoiceId}
        onGenerate={handleGenerateInvoice}
        onClose={() => setValidationResult(null)}
      />
    </div>
  );
}
