import React, { useEffect, useState } from 'react';
import { E_INVOICE_UNIT_OPTIONS } from '../../constants/eInvoiceMasters';

const defaultItem = {
  name: '',
  sku: '',
  hsnSac: '',
  category: 'General',
  stock: 0,
  lowStockLevel: 10,
  unit: 'PCS',
  salePrice: 0,
  purchasePrice: 0,
  itemType: 'goods',
  status: 'active',
  description: '',
};

export default function AddItemModal({ isOpen, onClose, onSave, initialData }) {
  const [itemType, setItemType] = useState('goods');
  const [form, setForm] = useState(defaultItem);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setForm({
      ...defaultItem,
      ...initialData,
      itemType: initialData?.itemType || 'goods',
    });
    setItemType(initialData?.itemType || 'goods');
    setError('');
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const name = form.name.trim();
    const sku = form.sku.trim();
    const hsnSac = form.hsnSac.trim();
    if (!name || !sku) {
      setError('Item name and SKU are required.');
      return;
    }
    if (hsnSac && !/^\d{4,8}$/.test(hsnSac)) {
      setError('Enter a valid HSN/SAC code.');
      return;
    }
    if (Number(form.stock) < 0 || Number(form.lowStockLevel) < 0 || Number(form.salePrice) < 0 || Number(form.purchasePrice) < 0) {
      setError('Stock and price fields cannot be negative.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave?.({
        ...form,
        name,
        sku,
        hsnSac,
        itemType,
        stock: Number(form.stock),
        lowStockLevel: Number(form.lowStockLevel),
        salePrice: Number(form.salePrice),
        purchasePrice: Number(form.purchasePrice),
      });
      onClose?.();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Failed to save item');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-[28px] border border-white/60 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gray-500">Inventory item</p>
            <h2 className="text-2xl font-black tracking-tight text-primary">{initialData?.id ? 'Edit Item' : 'Add New Item'}</h2>
          </div>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form className="dialog-form max-h-[calc(92vh-140px)] space-y-6 overflow-y-auto px-6 py-6" onSubmit={handleSubmit}>
          {error ? <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div> : null}

          <div className="flex flex-wrap gap-2 rounded-2xl border border-border bg-white p-1 w-fit">
            <button type="button" onClick={() => setItemType('goods')} className={`rounded-xl px-5 py-2 text-sm font-bold transition-colors ${itemType === 'goods' ? 'bg-primary text-white' : 'text-gray-500 hover:text-primary'}`}>
              Goods
            </button>
            <button type="button" onClick={() => setItemType('services')} className={`rounded-xl px-5 py-2 text-sm font-bold transition-colors ${itemType === 'services' ? 'bg-primary text-white' : 'text-gray-500 hover:text-primary'}`}>
              Services
            </button>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <label className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Item Name</span>
              <input value={form.name} onChange={(event) => updateField('name', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="Enter item name" />
            </label>
            <label className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">SKU</span>
              <input value={form.sku} onChange={(event) => updateField('sku', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="ART-4501" />
            </label>
            <label className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Category</span>
              <input value={form.category} onChange={(event) => updateField('category', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="Stationery" />
            </label>
            <label className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">HSN / SAC</span>
              <input value={form.hsnSac} onChange={(event) => updateField('hsnSac', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="Enter code" />
            </label>
            <label className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Unit</span>
              <input list="einvoice-unit-codes" value={form.unit} onChange={(event) => updateField('unit', event.target.value.toUpperCase())} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="PCS" />
            </label>
            <label className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Stock</span>
              <input type="number" value={form.stock} onChange={(event) => updateField('stock', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
            </label>
            <label className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Sale Price</span>
              <input type="number" value={form.salePrice} onChange={(event) => updateField('salePrice', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
            </label>
            <label className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Purchase Price</span>
              <input type="number" value={form.purchasePrice} onChange={(event) => updateField('purchasePrice', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
            </label>
            <label className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Low Stock Level</span>
              <input type="number" value={form.lowStockLevel} onChange={(event) => updateField('lowStockLevel', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
            </label>
          </div>

          <label className="block space-y-2">
            <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Description</span>
            <textarea value={form.description} onChange={(event) => updateField('description', event.target.value)} rows="3" className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="Product description for invoice" />
          </label>

          <div className="flex flex-col gap-3 border-t border-border pt-4 lg:flex-row lg:items-center lg:justify-end">
            <button type="button" onClick={onClose} className="rounded-xl px-5 py-3 text-sm font-bold text-gray-500 transition-colors hover:bg-gray-100">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white shadow-lg shadow-black/10 transition-all hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70">
              {saving ? 'Saving...' : 'Save Item'}
            </button>
          </div>
          <datalist id="einvoice-unit-codes">
            {E_INVOICE_UNIT_OPTIONS.map((unit) => (
              <option key={unit.code} value={unit.code}>{`${unit.code} - ${unit.label}`}</option>
            ))}
          </datalist>
        </form>
      </div>
    </div>
  );
}
