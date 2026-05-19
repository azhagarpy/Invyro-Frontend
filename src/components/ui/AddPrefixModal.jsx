import React, { useEffect, useState } from 'react';

const defaultPrefix = {
  prefix: '',
};

export default function AddPrefixModal({ isOpen, onClose, onSave }) {
  const [form, setForm] = useState(defaultPrefix);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setForm(defaultPrefix);
    setError('');
  }, [isOpen]);

  if (!isOpen) return null;

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const prefix = form.prefix.trim().toUpperCase();
    
    if (!prefix) {
      setError('Prefix is required.');
      return;
    }

    if (!/^[A-Z0-9\-]{1,20}$/.test(prefix)) {
      setError('Prefix must contain only uppercase letters, numbers, and hyphens (max 20 characters).');
      return;
    }

    setSaving(true);
    setError('');
    
    try {
      await onSave?.({ prefix });
      onClose?.();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Failed to create prefix');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-2xl overflow-hidden rounded-[28px] border border-white/60 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gray-500">Invoice Settings</p>
            <h2 className="text-2xl font-black tracking-tight text-primary">Create Invoice Prefix</h2>
          </div>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form className="dialog-form max-h-[calc(92vh-140px)] space-y-6 overflow-y-auto px-6 py-6" onSubmit={handleSubmit}>
          {error ? <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div> : null}

          <section className="space-y-4 rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
            <div>
              <h3 className="text-lg font-bold text-primary">Prefix Details</h3>
              <p className="text-sm text-gray-500">Define a unique prefix for your invoices (e.g., INV, INV-OUT, PO).</p>
            </div>
            <label className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Prefix</span>
              <input
                type="text"
                value={form.prefix}
                onChange={(event) => updateField('prefix', event.target.value.toUpperCase())}
                className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm font-mono outline-none focus:ring-2 focus:ring-primary/15"
                placeholder="INV"
                maxLength="20"
                autoFocus
              />
              <p className="text-xs text-gray-400">Uppercase letters, numbers, and hyphens only</p>
            </label>
          </section>

          <div className="flex flex-col gap-3 border-t border-border pt-4 lg:flex-row lg:items-center lg:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-5 py-3 text-sm font-bold text-gray-500 transition-colors hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-md transition-all hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Creating...' : 'Create Prefix'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
