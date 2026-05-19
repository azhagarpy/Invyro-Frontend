import React, { useEffect, useState } from 'react';

const defaultForm = {
  title: '',
  markup: '',
};

export default function TermsConditionModal({ isOpen, initialData, onClose, onSave }) {
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setForm({
      title: initialData?.title || '',
      markup: initialData?.markup || '',
    });
    setError('');
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const title = form.title.trim();
    const markup = form.markup.trim();
    if (!title) {
      setError('Title is required.');
      return;
    }
    if (!markup) {
      setError('Content is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave?.({ title, markup });
      onClose?.();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Failed to save terms');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-[28px] border border-white/60 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gray-500">Terms and conditions</p>
            <h2 className="text-2xl font-black tracking-tight text-primary">{initialData?.id ? 'Edit Terms & Conditions' : 'Add New Terms & Conditions'}</h2>
          </div>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form className="dialog-form max-h-[calc(92vh-140px)] space-y-6 overflow-y-auto px-6 py-6" onSubmit={handleSubmit}>
          {error ? <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div> : null}

          <label className="block space-y-2">
            <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Title</span>
            <input
              value={form.title}
              onChange={(event) => updateField('title', event.target.value)}
              className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15"
              placeholder="Example: Standard 30 Day Terms"
            />
          </label>

          <label className="block space-y-2">
            <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Content</span>
            <textarea
              value={form.markup}
              onChange={(event) => updateField('markup', event.target.value)}
              rows={8}
              className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15"
              placeholder="Write the terms and conditions content here. Use separate lines for each clause."
            />
          </label>

          <div className="flex flex-col gap-3 border-t border-border pt-4 lg:flex-row lg:items-center lg:justify-end">
            <button type="button" onClick={onClose} className="rounded-xl px-5 py-3 text-sm font-bold text-gray-500 transition-colors hover:bg-gray-100">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white shadow-lg shadow-black/10 transition-all hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70">
              {saving ? 'Saving...' : initialData?.id ? 'Update Terms' : 'Save Terms'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
