import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api';
import { E_INVOICE_STATE_OPTIONS } from '../../constants/eInvoiceMasters';

const countryOptions = ['India', 'United States', 'United Arab Emirates', 'Singapore', 'United Kingdom'];

const defaultParty = {
  companyName: '',
  gstin: '',
  vendorCode: '',
  mobileNo: '',
  address: '',
  pincode: '',
  city: '',
  state: '',
  country: 'India',
  paymentTerms: 'Net 30',
  creditPeriodDays: 30,
  openingBalance: 0,
  openingBalanceType: 'to receive',
  email: '',
  partyType: 'buyer',
  gstTreatmentTypeId: '',
  taxPreference: 'taxable',
  tdsEnabled: false,
  tdsPercentage: 0,
  tcsEnabled: false,
  tcsPercentage: 0,
};

export default function AddPartyModal({ isOpen, onClose, onSave, initialData }) {
  const [form, setForm] = useState(defaultParty);
  const [gstTreatments, setGstTreatments] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [gstLookupLoading, setGstLookupLoading] = useState(false);
  const [gstLookupMessage, setGstLookupMessage] = useState('');
  const [lastLookedUpGstin, setLastLookedUpGstin] = useState('');
  const [gstValidationState, setGstValidationState] = useState('idle');

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    async function loadTypes() {
      setLoading(true);
      try {
        const types = await api.gstTreatmentTypes();
        if (active) setGstTreatments(types || []);
      } catch (submissionError) {
        if (active) setError(submissionError instanceof Error ? submissionError.message : 'Failed to load GST treatment types');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadTypes();
    setForm({
      ...defaultParty,
      ...initialData,
      vendorCode: initialData?.vendorCode || initialData?.vendor_code || '',
      mobileNo: initialData?.mobileNo || initialData?.phone || '',
      state: (initialData?.state || '').toUpperCase(),
      gstTreatmentTypeId: initialData?.gstTreatmentTypeId ? String(initialData.gstTreatmentTypeId) : '',
      tdsEnabled: Boolean(initialData?.tdsEnabled),
      tcsEnabled: Boolean(initialData?.tcsEnabled),
    });
    setError('');
    setGstLookupLoading(false);
    setGstLookupMessage('');
    setLastLookedUpGstin('');
    setGstValidationState(initialData?.gstin ? 'valid' : 'idle');
    return () => {
      active = false;
    };
  }, [initialData, isOpen]);

  const gstTypeOptions = useMemo(() => gstTreatments, [gstTreatments]);

  if (!isOpen) return null;

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const applyGstinLookup = async () => {
    const gstin = form.gstin.trim().toUpperCase();
    if (gstin.length !== 15 || gstin === lastLookedUpGstin) return;

    setGstLookupLoading(true);
    setGstLookupMessage('');
    setError('');
    setGstValidationState('checking');

    try {
      const result = await api.lookupGstin(gstin);
      setLastLookedUpGstin(gstin);

      if (!result?.valid) {
        setGstLookupMessage(result?.error || result?.message || 'GSTIN lookup failed.');
        setGstValidationState('invalid');
        return;
      }

      const details = result.data || {};
      setForm((current) => ({
        ...current,
        gstin,
        companyName: details.businessName || details.tradeName || current.companyName,
        address: details.address || current.address,
        city: details.city || current.city,
        state: (details.state || current.state || '').toUpperCase(),
        pincode: details.pincode || current.pincode,
        country: 'India',
      }));
      setGstLookupMessage(result.message || 'GSTIN validated and details updated.');
      setGstValidationState('valid');
    } catch (lookupError) {
      setLastLookedUpGstin('');
      setGstLookupMessage(lookupError instanceof Error ? lookupError.message : 'GSTIN lookup failed.');
      setGstValidationState('invalid');
    } finally {
      setGstLookupLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const companyName = form.companyName.trim();
    const gstin = form.gstin.trim().toUpperCase();
    const mobileNo = form.mobileNo.trim();
    if (!companyName || !gstin || !mobileNo) {
      setError('GSTIN, company name, and mobile number are required.');
      return;
    }
    if (!/^[0-9A-Z]{15}$/.test(gstin)) {
      setError('Enter a valid 15-character GSTIN.');
      return;
    }
    if (gstValidationState !== 'valid') {
      setError(gstLookupLoading ? 'Please wait for GST verification to complete.' : 'Enter a valid GSTIN and complete verification before saving.');
      return;
    }
    if (!/^[0-9+\-()\s]{7,15}$/.test(mobileNo)) {
      setError('Enter a valid mobile number.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave?.({
        ...form,
        companyName,
        gstin,
        mobileNo,
        openingBalance: Number(form.openingBalance),
        creditPeriodDays: Number(form.creditPeriodDays),
        gstTreatmentTypeId: form.gstTreatmentTypeId ? Number(form.gstTreatmentTypeId) : null,
        tdsPercentage: Number(form.tdsPercentage),
        tcsPercentage: Number(form.tcsPercentage),
      });
      onClose?.();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Failed to save buyer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-[28px] border border-white/60 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gray-500">Buyer profile</p>
            <h2 className="text-2xl font-black tracking-tight text-primary">{initialData?.id ? 'Edit Buyer' : 'Add New Buyer'}</h2>
          </div>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form className="dialog-form max-h-[calc(92vh-140px)] space-y-6 overflow-y-auto px-6 py-6" onSubmit={handleSubmit}>
          {error ? <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div> : null}
          {loading ? <div className="rounded-2xl border border-border bg-white px-4 py-3 text-sm text-gray-500">Loading GST treatment types...</div> : null}
          {gstLookupMessage ? (
            <div className={`rounded-2xl px-4 py-3 text-sm font-medium ${gstLookupMessage.toLowerCase().includes('failed') || gstLookupMessage.toLowerCase().includes('invalid') ? 'border border-amber-200 bg-amber-50 text-amber-800' : 'border border-green-200 bg-green-50 text-green-700'}`}>
              {gstLookupMessage}
            </div>
          ) : null}

          <section className="space-y-4 rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
            <div>
              <h3 className="text-lg font-bold text-primary">Primary Details</h3>
              <p className="text-sm text-gray-500">Commercial identity and contact information.</p>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">GSTIN</span>
                <input
                  value={form.gstin}
                  onChange={(event) => {
                    const value = event.target.value.toUpperCase();
                    updateField('gstin', value);
                    setLastLookedUpGstin('');
                    setGstLookupMessage('');
                    setGstValidationState(value.trim().length === 0 ? 'idle' : 'editing');
                  }}
                  onBlur={applyGstinLookup}
                  className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm font-mono outline-none focus:ring-4 focus:ring-primary/10"
                  placeholder="27AAACN1234A1Z5"
                />
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  {gstLookupLoading ? (
                    <>
                      <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
                      <span>Verifying GSTIN...</span>
                    </>
                  ) : gstValidationState === 'valid' ? (
                    <span className="font-medium text-green-700">GSTIN verified</span>
                  ) : gstValidationState === 'invalid' ? (
                    <span className="font-medium text-red-700">GSTIN not verified</span>
                  ) : (
                    <span>Enter a GSTIN and tab out to validate and autofill address.</span>
                  )}
                </div>
              </label>
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Company Name</span>
                <input value={form.companyName} onChange={(event) => updateField('companyName', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="Legal business name" />
              </label>
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Mobile No.</span>
                <input value={form.mobileNo} onChange={(event) => updateField('mobileNo', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="Phone Number" />
              </label>
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Email ID</span>
                <input type="email" value={form.email} onChange={(event) => updateField('email', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="mail@company.com" />
              </label>
              
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Vendor Code(Optional)</span>
                <input value={form.vendorCode} onChange={(event) => updateField('vendorCode', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="Vendor Code" />
              </label>
            </div>
          </section>

          <section className="space-y-4 rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
            <div>
              <h3 className="text-lg font-bold text-primary">Billing Address</h3>
              <p className="text-sm text-gray-500">Address information used on invoices.</p>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <label className="space-y-2 lg:col-span-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Address</span>
                <textarea value={form.address} onChange={(event) => updateField('address', event.target.value)} rows="3" className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="Billing address" />
              </label>
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Pincode</span>
                <input value={form.pincode} onChange={(event) => updateField('pincode', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="600005" />
              </label>
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">City</span>
                <input value={form.city} onChange={(event) => updateField('city', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="Ariyalur" />
              </label>
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">State</span>
                <select value={form.state} onChange={(event) => updateField('state', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10">
                  <option value="">Select state</option>
                  {E_INVOICE_STATE_OPTIONS.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Country</span>
                <select value={form.country} onChange={(event) => updateField('country', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10">
                  {countryOptions.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section className="space-y-4 rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
            <div>
              <h3 className="text-lg font-bold text-primary">Basic Details</h3>
              <p className="text-sm text-gray-500">Payment terms and opening balances.</p>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Payment Terms</span>
                <select value={form.paymentTerms} onChange={(event) => updateField('paymentTerms', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10">
                  <option>Net 7</option>
                  <option>Net 15</option>
                  <option>Net 30</option>
                  <option>Net 45</option>
                  <option>Due on Receipt</option>
                </select>
              </label>
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Credit Period (Days)</span>
                <input list="credit-days" type="number" min="0" value={form.creditPeriodDays} onChange={(event) => updateField('creditPeriodDays', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" />
                <datalist id="credit-days">
                  {[0, 7, 15, 30, 45, 60, 90, 120].map((days) => (
                    <option key={days} value={days} />
                  ))}
                </datalist>
              </label>
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Opening Balance</span>
                <input type="number" value={form.openingBalance} onChange={(event) => updateField('openingBalance', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" />
              </label>
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Opening Balance Type</span>
                <select value={form.openingBalanceType} onChange={(event) => updateField('openingBalanceType', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10">
                  <option value="to pay">To Pay</option>
                  <option value="to receive">To Receive</option>
                </select>
              </label>
            </div>
          </section>

          <section className="space-y-4 rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
            <div>
              <h3 className="text-lg font-bold text-primary">Other Details</h3>
              <p className="text-sm text-gray-500">Tax treatment and compliance settings.</p>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Party Type</span>
                <select value={form.partyType} onChange={(event) => updateField('partyType', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10">
                  <option value="buyer">Buyer</option>
                  <option value="vendor">Vendor</option>
                  <option value="both">Both</option>
                </select>
              </label>
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">GST Treatment Type</span>
                <select value={form.gstTreatmentTypeId} onChange={(event) => updateField('gstTreatmentTypeId', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10">
                  <option value="">Select GST treatment</option>
                  {gstTypeOptions.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Tax Preference</span>
                <select value={form.taxPreference} onChange={(event) => updateField('taxPreference', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10">
                  <option value="taxable">Taxable</option>
                  <option value="tax exempt">Tax Exempt</option>
                </select>
              </label>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-border bg-gray-50 p-4">
                <label className="flex items-center gap-3">
                  <input type="checkbox" checked={form.tdsEnabled} onChange={(event) => updateField('tdsEnabled', event.target.checked)} className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20" />
                  <span className="text-sm font-semibold text-primary">TDS Enabled</span>
                </label>
                {form.tdsEnabled ? (
                  <label className="mt-4 block space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">TDS Percentage</span>
                    <input type="number" step="0.01" value={form.tdsPercentage} onChange={(event) => updateField('tdsPercentage', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" />
                  </label>
                ) : null}
              </div>

              <div className="rounded-2xl border border-border bg-gray-50 p-4">
                <label className="flex items-center gap-3">
                  <input type="checkbox" checked={form.tcsEnabled} onChange={(event) => updateField('tcsEnabled', event.target.checked)} className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20" />
                  <span className="text-sm font-semibold text-primary">TCS Enabled</span>
                </label>
                {form.tcsEnabled ? (
                  <label className="mt-4 block space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">TCS Percentage</span>
                    <input type="number" step="0.01" value={form.tcsPercentage} onChange={(event) => updateField('tcsPercentage', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" />
                  </label>
                ) : null}
              </div>
            </div>
          </section>

          <div className="flex flex-col gap-3 border-t border-border pt-4 lg:flex-row lg:items-center lg:justify-end">
            <button type="button" onClick={onClose} className="rounded-xl px-5 py-3 text-sm font-bold text-gray-500 transition-colors hover:bg-gray-100">
              Cancel
            </button>
            <button type="submit" disabled={saving || gstLookupLoading || gstValidationState !== 'valid'} className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white shadow-lg shadow-black/10 transition-all hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70">
              {saving ? 'Saving...' : 'Save Buyer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
