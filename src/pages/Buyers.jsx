import React, { useMemo, useState } from 'react';
import AddPartyModal from '../components/ui/AddPartyModal';
import EmptyState from '../components/common/EmptyState';
import MetricCard from '../components/common/MetricCard';
import PageHeader from '../components/common/PageHeader';
import ResponsiveDataView from '../components/common/ResponsiveDataView';
import IconActionButton from '../components/common/IconActionButton';
import { api } from '../services/api';
import { downloadCsv } from '../utils/export';
import { useResource } from '../hooks/useResource';

function buyerStatusTone(status) {
  switch (String(status || '').toLowerCase()) {
    case 'active':
      return 'success';
    case 'on hold':
      return 'warning';
    case 'inactive':
      return 'neutral';
    default:
      return 'neutral';
  }
}

export default function Buyers() {
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [status, setStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBuyer, setEditingBuyer] = useState(null);

  const params = useMemo(() => ({ search, city, status }), [city, search, status]);
  const { data, loading, error, setData } = useResource(() => api.listBuyers(params), [params]);

  const buyers = useMemo(() => data ?? [], [data]);
  const totals = useMemo(() => {
    const active = buyers.filter((buyer) => String(buyer.status).toLowerCase() === 'active').length;
    const onHold = buyers.filter((buyer) => String(buyer.status).toLowerCase() === 'on hold').length;
    const cities = new Set(buyers.map((buyer) => buyer.city).filter(Boolean)).size;
    return { total: buyers.length, active, onHold, cities };
  }, [buyers]);

  const refresh = async () => {
    const result = await api.listBuyers(params);
    setData(result);
  };

  const saveBuyer = async (payload) => {
    if (editingBuyer?.id) {
      await api.updateBuyer(editingBuyer.id, payload);
    } else {
      await api.createBuyer(payload);
    }
    await refresh();
    setEditingBuyer(null);
    setModalOpen(false);
  };

  const columns = [
    { key: 'companyName', label: 'Company Name' },
    { key: 'gstin', label: 'GSTIN' },
    { key: 'mobileNo', label: 'Mobile' },
    { key: 'location', label: 'Location' },
    { key: 'status', label: 'Status' },
    { key: 'actions', label: 'Actions', className: 'text-right' },
  ];

  const exportRows = buyers.map((buyer) => ({
    companyName: buyer.companyName,
    gstin: buyer.gstin,
    mobileNo: buyer.mobileNo,
    email: buyer.email,
    address: buyer.address,
    city: buyer.city,
    state: buyer.state,
    country: buyer.country,
  }));

  return (
    <div className="space-y-6 py-4 lg:py-6">
      <PageHeader
        breadcrumb="Directory"
        title="Buyers"
        description="Manage GST profiles, billing details, and tax preferences."
        actions={
          <>
            <button onClick={() => downloadCsv('buyers.csv', exportRows)} className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-primary shadow-sm transition-colors hover:bg-gray-50">
              Export CSV
            </button>
            <button onClick={() => { setEditingBuyer(null); setModalOpen(true); }} className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-black/10 transition-transform hover:scale-[1.01]">
              Add Buyer
            </button>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Buyers" value={loading ? '...' : totals.total} helper="All commercial accounts" icon="groups" tone="accent" />
        <MetricCard label="Active Buyers" value={loading ? '...' : totals.active} helper="Currently trading" icon="verified" tone="success" />
        <MetricCard label="On Hold" value={loading ? '...' : totals.onHold} helper="Needs review or follow-up" icon="pause_circle" tone="warning" />
        <MetricCard label="Cities" value={loading ? '...' : totals.cities} helper="Distribution across regions" icon="location_on" tone="neutral" />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm lg:flex-row lg:items-end">
        <label className="flex-1 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Search</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search company or GSTIN" className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
        </label>
        <label className="space-y-2 lg:w-56">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">City</span>
          <input value={city} onChange={(event) => setCity(event.target.value)} placeholder="All cities" className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
        </label>
        <label className="space-y-2 lg:w-56">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15">
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="on hold">On Hold</option>
          </select>
        </label>
        <button
          onClick={() => {
            setSearch('');
            setCity('');
            setStatus('');
          }}
          className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50"
        >
          Clear Filters
        </button>
      </div>

      {error ? (
        <EmptyState
          title="Buyer data is unavailable"
          description={error}
          action={
            <button onClick={refresh} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white">
              Retry
            </button>
          }
        />
      ) : (
        <ResponsiveDataView
          title="Buyer Records"
          description="Create, edit, and delete buyers without leaving the page."
          columns={columns}
          rows={buyers}
          loading={loading}
          onRetry={refresh}
          emptyTitle="No buyers found"
          emptyDescription="Try clearing the filters or add a new buyer."
          renderRow={(rows) =>
            rows.map((buyer) => (
              <tr key={buyer.id}>
                <td className="px-6 py-4">
                  <div className="font-semibold text-primary truncate" title={buyer.companyName}>
                    {buyer.companyName}
                    {buyer.partyType || buyer.tier ? <span className="font-normal text-gray-500">{` • ${buyer.partyType || buyer.tier}`}</span> : null}
                  </div>
                </td>
                <td className="px-6 py-4 font-mono text-sm text-gray-500">{buyer.gstin}</td>
                <td className="px-6 py-4">
                  <div className="font-semibold text-primary truncate" title={buyer.mobileNo || ''}>
                    {buyer.mobileNo}
                    {buyer.email ? <span className="font-normal text-gray-500">{` • ${buyer.email}`}</span> : null}
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  <div className="truncate" title={[buyer.city, buyer.state].filter(Boolean).join(', ')}>
                    {[buyer.city, buyer.state].filter(Boolean).join(', ') || '-'}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold capitalize ${buyerStatusTone(buyer.status) === 'success' ? 'border-green-200 bg-green-50 text-green-700' : buyerStatusTone(buyer.status) === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                    {buyer.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <IconActionButton
                      type="button"
                      icon="edit"
                      title="Edit"
                      aria-label={`Edit ${buyer.companyName}`}
                      onClick={() => {
                        setEditingBuyer(buyer);
                        setModalOpen(true);
                      }}
                    />
                    <IconActionButton
                      type="button"
                      icon="delete"
                      tone="danger"
                      title="Delete"
                      aria-label={`Delete ${buyer.companyName}`}
                      onClick={async () => {
                        if (window.confirm(`Delete ${buyer.companyName}?`)) {
                          await api.deleteBuyer(buyer.id);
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
            rows.map((buyer) => (
              <article key={buyer.id} className="rounded-2xl border border-border bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-primary">{buyer.companyName}</div>
                    <div className="mt-1 text-xs font-mono text-gray-500">{buyer.gstin}</div>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${buyerStatusTone(buyer.status) === 'success' ? 'border-green-200 bg-green-50 text-green-700' : buyerStatusTone(buyer.status) === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                    {buyer.status}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-gray-50 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Mobile</div>
                    <div className="mt-1 font-semibold text-primary">{buyer.mobileNo}</div>
                  </div>
                  <div className="rounded-xl bg-gray-50 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">City</div>
                    <div className="mt-1 font-semibold text-primary">{buyer.city}</div>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <IconActionButton
                    as="button"
                    type="button"
                    icon="edit"
                    title="Edit"
                    aria-label={`Edit ${buyer.companyName}`}
                    onClick={() => {
                      setEditingBuyer(buyer);
                      setModalOpen(true);
                    }}
                  />
                  <IconActionButton
                    as="button"
                    type="button"
                    icon="delete"
                    tone="danger"
                    title="Delete"
                    aria-label={`Delete ${buyer.companyName}`}
                    onClick={async () => {
                      if (window.confirm(`Delete ${buyer.companyName}?`)) {
                        await api.deleteBuyer(buyer.id);
                        await refresh();
                      }
                    }}
                  />
                </div>
              </article>
            ))
          }
          footer={
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
              <span>{buyers.length} buyers shown</span>
              <span>Synced from SQLite</span>
            </div>
          }
        />
      )}

      <AddPartyModal
        isOpen={modalOpen}
        initialData={editingBuyer}
        onClose={() => {
          setModalOpen(false);
          setEditingBuyer(null);
        }}
        onSave={saveBuyer}
      />
    </div>
  );
}
