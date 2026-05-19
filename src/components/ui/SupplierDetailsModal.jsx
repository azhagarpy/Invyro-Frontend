import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api';
import { E_INVOICE_STATE_OPTIONS } from '../../constants/eInvoiceMasters';

const defaultProfile = {
  companyName: '',
  gstin: '',
  address: '',
  phone: '',
  email: '',
  pan: '',
  logo: '',
  city: '',
  state: '',
  pincode: '',
};

export default function SupplierDetailsModal({ isOpen, onClose, onSaved }) {
  const [form, setForm] = useState(defaultProfile);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [gstLookupLoading, setGstLookupLoading] = useState(false);
  const [gstLookupMessage, setGstLookupMessage] = useState('');
  const [lastLookedUpGstin, setLastLookedUpGstin] = useState('');
  const [gstValidationState, setGstValidationState] = useState('idle');

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      if (!isOpen) return;
      setLoading(true);
      setError('');
      try {
        const profile = await api.companyProfile();
        if (!active) return;
        setForm({
          companyName: profile.companyName || '',
          gstin: profile.gstin || '',
          address: profile.address || '',
          phone: profile.phone || '',
          email: profile.email || '',
          pan: profile.pan || '',
          logo: profile.logo || '',
          city: profile.city || '',
          state: (profile.state || '').toUpperCase(),
          pincode: profile.pincode || '',
        });
        setGstLookupLoading(false);
        setGstLookupMessage('');
        setLastLookedUpGstin('');
        setGstValidationState(profile.gstin ? 'valid' : 'idle');
      } catch (submissionError) {
        if (active) {
          setError(submissionError instanceof Error ? submissionError.message : 'Failed to load supplier details');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [isOpen]);

  const logoPreview = useMemo(() => {
    if (!form.logo) return '';
    return form.logo.startsWith('data:') ? form.logo : form.logo;
  }, [form.logo]);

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
      }));
      setGstLookupMessage(result.message || 'GSTIN validated and company details updated.');
      setGstValidationState('valid');
    } catch (lookupError) {
      setLastLookedUpGstin('');
      setGstLookupMessage(lookupError instanceof Error ? lookupError.message : 'GSTIN lookup failed.');
      setGstValidationState('invalid');
    } finally {
      setGstLookupLoading(false);
    }
  };

  const handleLogoUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateField('logo', String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.companyName.trim()) {
      setError('Company name is required.');
      return;
    }
    if (!form.gstin.trim()) {
      setError('GSTIN is required.');
      return;
    }
    if (gstValidationState !== 'valid') {
      setError(gstLookupLoading ? 'Please wait for GST verification to complete.' : 'Enter a valid GSTIN and complete verification before saving.');
      return;
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const updatedProfile = await api.updateCompanyProfile(form);
      await onSaved?.(updatedProfile);
      onClose?.();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Failed to save supplier details');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-[28px] border border-white/60 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gray-500">Company profile</p>
            <h2 className="text-2xl font-black tracking-tight text-primary">Edit Company Details</h2>
          </div>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form className="dialog-form max-h-[calc(92vh-140px)] space-y-6 overflow-y-auto px-6 py-6" onSubmit={handleSubmit}>
          {loading ? <div className="rounded-2xl border border-border bg-white px-4 py-3 text-sm text-gray-500">Loading company profile...</div> : null}
          {error ? <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div> : null}
          {gstLookupMessage ? (
            <div className={`rounded-2xl px-4 py-3 text-sm font-medium ${gstLookupMessage.toLowerCase().includes('failed') || gstLookupMessage.toLowerCase().includes('invalid') ? 'border border-amber-200 bg-amber-50 text-amber-800' : 'border border-green-200 bg-green-50 text-green-700'}`}>
              {gstLookupMessage}
            </div>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-2">
            <label className="space-y-2 lg:col-span-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Company Name</span>
              <input value={form.companyName} onChange={(event) => updateField('companyName', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="Company name" />
            </label>
            <label className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">GST</span>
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
                placeholder="GSTIN"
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
              <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">PAN</span>
              <input value={form.pan} onChange={(event) => updateField('pan', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm font-mono outline-none focus:ring-4 focus:ring-primary/10" placeholder="PAN" />
            </label>
            <label className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Email</span>
              <input type="email" value={form.email} onChange={(event) => updateField('email', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="finance@company.com" />
            </label>
            <label className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Phone</span>
              <input value={form.phone} onChange={(event) => updateField('phone', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="Mobile number" />
            </label>
            <label className="space-y-2 lg:col-span-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Address</span>
              <textarea value={form.address} onChange={(event) => updateField('address', event.target.value)} rows="3" className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="Office address" />
            </label>
            <label className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">City</span>
              <input value={form.city} onChange={(event) => updateField('city', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="City" />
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
              <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Pincode</span>
              <input value={form.pincode} onChange={(event) => updateField('pincode', event.target.value)} className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="Postal code" />
            </label>
            <label className="space-y-2 lg:col-span-2">
              <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Company Logo</span>
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="block w-full rounded-2xl border border-dashed border-border bg-white px-4 py-3 text-sm outline-none file:mr-4 file:rounded-xl file:border-0 file:bg-primary file:px-4 file:py-2 file:text-sm file:font-bold file:text-white" />
              {logoPreview ? <img src={logoPreview} alt="Company logo preview" className="mt-3 h-24 rounded-2xl border border-border bg-white object-contain p-3" /> : null}
            </label>
          </div>

          <div className="flex flex-col gap-3 border-t border-border pt-4 lg:flex-row lg:items-center lg:justify-end">
            <button type="button" onClick={onClose} className="rounded-xl px-5 py-3 text-sm font-bold text-gray-500 transition-colors hover:bg-gray-100">
              Cancel
            </button>
            <button type="submit" disabled={saving || gstLookupLoading || gstValidationState !== 'valid'} className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white shadow-lg shadow-black/10 transition-all hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70">
              {saving ? 'Saving...' : 'Save Supplier Details'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
