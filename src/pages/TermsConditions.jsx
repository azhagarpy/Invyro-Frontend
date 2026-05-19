import React, { useMemo, useState } from 'react';
import EmptyState from '../components/common/EmptyState';
import MetricCard from '../components/common/MetricCard';
import PageHeader from '../components/common/PageHeader';
import ResponsiveDataView from '../components/common/ResponsiveDataView';
import IconActionButton from '../components/common/IconActionButton';
import TermsConditionModal from '../components/ui/TermsConditionModal';
import { api } from '../services/api';
import { formatDate } from '../utils/export';
import { useResource } from '../hooks/useResource';

function countClauses(markup) {
  return String(markup || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean).length;
}

export default function TermsConditions() {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTerm, setEditingTerm] = useState(null);

  const params = useMemo(() => ({ search }), [search]);
  const { data, loading, error, setData } = useResource(() => api.listInvoiceTerms(params), [params]);

  const terms = useMemo(() => data ?? [], [data]);
  const totals = useMemo(() => {
    const active = terms.filter((term) => term.active).length;
    const clauses = terms.reduce((sum, term) => sum + countClauses(term.markup), 0);
    const avgClauses = terms.length ? Math.round((clauses / terms.length) * 10) / 10 : 0;
    return {
      total: terms.length,
      active,
      avgClauses,
    };
  }, [terms]);

  const refresh = async () => {
    const result = await api.listInvoiceTerms(params);
    setData(result);
  };

  const openCreate = () => {
    setEditingTerm(null);
    setModalOpen(true);
  };

  const openEdit = (term) => {
    setEditingTerm(term);
    setModalOpen(true);
  };

  const saveTerm = async (payload) => {
    if (editingTerm?.id) {
      await api.updateInvoiceTerm(editingTerm.id, payload);
    } else {
      await api.createInvoiceTerm(payload);
    }
    await refresh();
    setEditingTerm(null);
    setModalOpen(false);
  };

  const removeTerm = async (term) => {
    if (!window.confirm(`Delete ${term.title}?`)) return;
    await api.deleteInvoiceTerm(term.id);
    await refresh();
  };

  const columns = [
    { key: 'title', label: 'Title' },
    { key: 'preview', label: 'Preview' },
    { key: 'clauses', label: 'Clauses' },
    { key: 'created', label: 'Created' },
    { key: 'actions', label: 'Actions', className: 'text-right' },
  ];

  return (
    <div className="space-y-6 py-4 lg:py-6">
      <PageHeader
        breadcrumb="Admin"
        title="Terms & Conditions"
        description="Create, update, and remove invoice terms from a central place."
        actions={
          <>
            <button onClick={() => setSearch('')} className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-primary shadow-sm transition-colors hover:bg-gray-50">
              Clear Filters
            </button>
            <button onClick={openCreate} className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-black/10 transition-transform hover:scale-[1.01]">
              Add New Terms
            </button>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Terms" value={loading ? '...' : totals.total} helper="Stored invoice rules" icon="description" tone="accent" />
        <MetricCard label="Active Terms" value={loading ? '...' : totals.active} helper="Available for selection" icon="check_circle" tone="success" />
        <MetricCard label="Average Clauses" value={loading ? '...' : totals.avgClauses} helper="Average lines per record" icon="notes" tone="neutral" />
        <MetricCard label="Filter Matches" value={loading ? '...' : terms.length} helper="Current search results" icon="search" tone="warning" />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm lg:flex-row lg:items-end">
        <label className="flex-1 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Search</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title or content" className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
        </label>
        <button
          onClick={() => setSearch('')}
          className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50"
        >
          Clear Search
        </button>
      </div>

      {error ? (
        <EmptyState
          title="Terms could not be loaded"
          description={error}
          action={
            <button onClick={refresh} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white">
              Retry
            </button>
          }
        />
      ) : (
        <ResponsiveDataView
          title="Terms Records"
          description="Use this list to keep all invoice clauses in one place."
          columns={columns}
          rows={terms}
          loading={loading}
          onRetry={refresh}
          emptyTitle="No terms records"
          emptyDescription="Add your first terms and conditions record."
          renderRow={(rows) =>
            rows.map((term) => (
              <tr key={term.id}>
                <td className="px-6 py-4">
                  <div className="font-semibold text-primary truncate" title={term.title}>
                    {term.title}
                    <span className="font-normal text-gray-500">{` • ${term.active ? 'Active' : 'Inactive'}`}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  <p className="max-w-xl truncate">{String(term.markup || '').split('\n').filter(Boolean)[0] || 'No preview available'}</p>
                </td>
                <td className="px-6 py-4 text-sm font-semibold text-primary">{countClauses(term.markup)}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{formatDate(term.createdAt)}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <IconActionButton type="button" icon="edit" title="Edit" aria-label={`Edit ${term.title}`} onClick={() => openEdit(term)} />
                    <IconActionButton
                      type="button"
                      icon="delete"
                      tone="danger"
                      title="Delete"
                      aria-label={`Delete ${term.title}`}
                      onClick={() => removeTerm(term)}
                    />
                  </div>
                </td>
              </tr>
            ))
          }
          renderMobileRow={(rows) =>
            rows.map((term) => (
              <article key={term.id} className="rounded-2xl border border-border bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-primary">{term.title}</div>
                    <div className="mt-1 text-xs text-gray-500">{formatDate(term.createdAt)}</div>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${term.active ? 'border-green-200 bg-green-50 text-green-700' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                    {term.active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="mt-4 rounded-xl bg-gray-50 p-3 text-sm text-gray-600">{String(term.markup || '').split('\n').filter(Boolean)[0] || 'No preview available'}</p>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-gray-50 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Clauses</div>
                    <div className="mt-1 font-semibold text-primary">{countClauses(term.markup)}</div>
                  </div>
                  <div className="rounded-xl bg-gray-50 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Created</div>
                    <div className="mt-1 font-semibold text-primary">{formatDate(term.createdAt)}</div>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <IconActionButton as="button" type="button" icon="edit" title="Edit" aria-label={`Edit ${term.title}`} onClick={() => openEdit(term)} />
                  <IconActionButton
                    as="button"
                    type="button"
                    icon="delete"
                    tone="danger"
                    title="Delete"
                    aria-label={`Delete ${term.title}`}
                    onClick={() => removeTerm(term)}
                  />
                </div>
              </article>
            ))
          }
          footer={
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
              <span>{terms.length} records shown</span>
              <span>Synced from SQLite</span>
            </div>
          }
        />
      )}

      <TermsConditionModal
        isOpen={modalOpen}
        initialData={editingTerm}
        onClose={() => {
          setModalOpen(false);
          setEditingTerm(null);
        }}
        onSave={saveTerm}
      />
    </div>
  );
}
