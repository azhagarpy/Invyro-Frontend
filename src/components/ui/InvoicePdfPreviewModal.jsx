import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api';
import { downloadBlob } from '../../utils/export';

export default function InvoicePdfPreviewModal({ isOpen, invoice, onClose }) {
  // Fallback templates
  const defaultTemplates = [
    { id: 'invoice', label: 'Classic Invoice', description: 'Clean and professional invoice layout' },
    { id: 'invoice-colorful', label: 'Colorful Invoice', description: 'Vibrant invoice design with colors' },
    { id: 'skt-template', label: 'SKT template', description: 'SKT Invoice template' },
  ];

  const [templates, setTemplates] = useState(defaultTemplates);
  const [template, setTemplate] = useState('invoice');
  const [blob, setBlob] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [loadingTemplates, setLoadingTemplates] = useState(false);

  const previewUrl = useMemo(() => {
    if (!blob) {
      console.log('[PDF Preview URL] No blob, returning empty string');
      return '';
    }
    const url = URL.createObjectURL(blob);
    console.log('[PDF Preview URL] Created object URL:', {
      url,
      blobType: blob.type,
      blobSize: blob.size,
      blobConstructor: blob.constructor.name
    });
    return url;
  }, [blob]);

  // Fetch available templates on mount
  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        setLoadingTemplates(true);
        setError('');
        const response = await fetch('/api/invoices/templates');
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        console.log('Templates loaded:', data);
        if (Array.isArray(data) && data.length > 0) {
          setTemplates(data);
          if (!template) {
            setTemplate(data[0].id);
          }
        } else {
          // Fallback templates if API returns empty
          const fallback = [
            { id: 'invoice', label: 'Classic Invoice', description: 'Clean and professional invoice layout' },
            { id: 'invoice-colorful', label: 'Colorful Invoice', description: 'Vibrant invoice design with colors' },
            { id: 'skt-template', label: 'SKT template', description: 'SKT Invoice template' },
          ];
          setTemplates(fallback);
          if (!template) {
            setTemplate(fallback[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load templates:', err);
        // Use fallback templates on error
        const fallback = [
          { id: 'invoice', label: 'Classic Invoice', description: 'Clean and professional invoice layout' },
          { id: 'invoice-colorful', label: 'Colorful Invoice', description: 'Vibrant invoice design with colors' },
          { id: 'skt-template', label: 'SKT template', description: 'SKT Invoice template' },
        ];
        setTemplates(fallback);
        if (!template) {
          setTemplate(fallback[0].id);
        }
      } finally {
        setLoadingTemplates(false);
      }
    };

    if (isOpen) {
      fetchTemplates();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setBlob(null);
    setError('');
    // Reset to first template when modal opens for a different invoice
    if (templates.length > 0) {
      setTemplate(templates[0].id);
    }
  }, [isOpen, invoice, templates]);

  useEffect(() => {
    if (!isOpen || !invoice?.id) return undefined;

    let cancelled = false;

    const loadPreview = async () => {
      setLoading(true);
      setError('');
      setBlob(null);
      try {
        console.log(`[PDF Preview] Loading PDF for invoice ${invoice.id}, template: ${template}`);
        const pdfBlob = await api.getInvoicePdfBlob(invoice.id, { template, preview: '1' });
        console.log('[PDF Preview] Received blob:', { type: pdfBlob.type, size: pdfBlob.size });
        if (cancelled) return;
        setBlob(pdfBlob);
      } catch (previewError) {
        console.error('[PDF Preview] Error loading PDF:', previewError);
        if (!cancelled) {
          const errorMessage = previewError instanceof Error ? previewError.message : 'Failed to load PDF preview';
          setError(errorMessage);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadPreview();

    return () => {
      cancelled = true;
    };
  }, [invoice?.id, isOpen, template]);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  if (!isOpen || !invoice) return null;

  const handleDownload = async () => {
    if (!invoice?.id) return;
    const pdfBlob = blob || await api.getInvoicePdfBlob(invoice.id, { template });
    downloadBlob(`${invoice.invoiceNumber || `invoice-${invoice.id}`}-${template}.pdf`, pdfBlob);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-[28px] border border-white/60 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gray-500">PDF preview</p>
            <h2 className="text-2xl font-black tracking-tight text-primary">{invoice.invoiceNumber}</h2>
          </div>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="grid flex-1 gap-0 overflow-hidden lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="border-b border-border bg-surface-container-low p-4 lg:border-b-0 lg:border-r">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Template</div>
              {loadingTemplates ? (
                <div className="text-xs text-gray-500">Loading templates...</div>
              ) : templates.length === 0 ? (
                <div className="text-xs text-red-600">No templates available</div>
              ) : (
                <div className="space-y-2">
                  {templates.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setTemplate(entry.id)}
                      className={`w-full rounded-2xl border px-4 py-3 text-left transition-colors ${
                        template === entry.id
                          ? 'border-primary bg-primary text-white'
                          : 'border-border bg-white text-primary hover:bg-gray-50'
                      }`}
                    >
                      <div className="text-sm font-bold">{entry.label}</div>
                      <div className={`mt-1 text-xs ${template === entry.id ? 'text-white/80' : 'text-gray-500'}`}>{entry.description}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 space-y-3 rounded-2xl border border-border bg-white p-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Invoice</div>
              <div className="text-sm font-semibold text-primary">{invoice.buyerCompany || invoice.buyerName || 'Customer'}</div>
              <div className="text-xs text-gray-500">{invoice.invoiceDate}</div>
              <div className="text-xs text-gray-500">Amount: {invoice.totalAmount}</div>
            </div>

            <div className="mt-6 flex flex-col gap-2">
              <button type="button" onClick={handleDownload} disabled={loading} className="rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white disabled:opacity-70">
                {loading ? 'Preparing...' : 'Download PDF'}
              </button>
              <button type="button" onClick={onClose} className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-primary">
                Close
              </button>
            </div>
          </aside>

          <section className="relative min-h-[60vh] bg-neutral-100 p-3 lg:p-5">
            {error ? (
              <div className="flex h-full items-center justify-center rounded-2xl border border-red-100 bg-red-50 px-4 py-6 text-center text-sm font-medium text-red-700">
                <div>
                  <p className="mb-4">{error}</p>
                  <button 
                    type="button" 
                    onClick={() => {
                      setBlob(null);
                      setError('');
                      setTemplate(templates[0]?.id || 'invoice');
                    }}
                    className="px-4 py-2 bg-red-700 text-white rounded-lg hover:bg-red-800"
                  >
                    Retry
                  </button>
                </div>
              </div>
            ) : loading ? (
              <div className="flex h-full items-center justify-center rounded-2xl border border-border bg-white px-4 py-6 text-sm font-semibold text-gray-500">
                Loading PDF preview...
              </div>
            ) : previewUrl && blob ? (
              <iframe 
                key={previewUrl}
                title={`PDF preview - ${invoice.invoiceNumber}`} 
                src={previewUrl} 
                className="h-full min-h-[70vh] w-full rounded-2xl border border-border bg-white shadow-sm"
                onError={() => {
                  console.error('[Iframe] Error loading PDF iframe');
                  setError('PDF viewer failed to load. The PDF may be invalid or corrupted.');
                }}
              />
            ) : (
              <div className="flex h-full items-center justify-center rounded-2xl border border-border bg-white px-4 py-6 text-sm font-semibold text-gray-500">
                Select a template to preview the PDF.
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
