import React, { useMemo, useState } from 'react';
import EmptyState from '../components/common/EmptyState';
import MetricCard from '../components/common/MetricCard';
import PageHeader from '../components/common/PageHeader';
import ResponsiveDataView from '../components/common/ResponsiveDataView';
import IconActionButton from '../components/common/IconActionButton';
import { api } from '../services/api';
import { useResource } from '../hooks/useResource';

const defaultForm = {
  name: '',
  username: '',
  password: '',
  status: 'active',
};

const defaultActivityFilters = {
  role: 'supervisor',
  action: 'all',
  entityType: 'all',
  search: '',
  dateFrom: '',
  dateTo: '',
};

function formatDateTime(value) {
  return value ? new Date(value).toLocaleString() : '-';
}

export default function Supervisors() {
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState(null);
  const [activityFilters, setActivityFilters] = useState(defaultActivityFilters);
  const { data: supervisorsData, loading, error, setData: setSupervisors } = useResource(() => api.supervisors(), []);
  const { data: activityData, setData: setActivityData } = useResource(() => api.activityLogs(), []);
  const supervisors = useMemo(() => supervisorsData ?? [], [supervisorsData]);
  const activities = useMemo(() => activityData ?? [], [activityData]);

  const filteredActivities = useMemo(() => {
    const search = activityFilters.search.trim().toLowerCase();
    return activities.filter((entry) => {
      const createdDate = entry.createdAt ? new Date(entry.createdAt) : null;
      const haystack = [entry.userName, entry.userRole, entry.action, entry.entityType, entry.summary].filter(Boolean).join(' ').toLowerCase();
      return (
        (activityFilters.role === 'all' || String(entry.userRole || '').toLowerCase() === activityFilters.role) &&
        (activityFilters.action === 'all' || entry.action === activityFilters.action) &&
        (activityFilters.entityType === 'all' || entry.entityType === activityFilters.entityType) &&
        (!activityFilters.dateFrom || (createdDate && createdDate >= new Date(`${activityFilters.dateFrom}T00:00:00`))) &&
        (!activityFilters.dateTo || (createdDate && createdDate <= new Date(`${activityFilters.dateTo}T23:59:59`))) &&
        (!search || haystack.includes(search))
      );
    });
  }, [activities, activityFilters]);

  const activityActions = useMemo(() => [...new Set(activities.map((entry) => entry.action).filter(Boolean))].sort(), [activities]);
  const activityEntityTypes = useMemo(() => [...new Set(activities.map((entry) => entry.entityType).filter(Boolean))].sort(), [activities]);

  const updateField = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const updateActivityFilter = (field, value) => setActivityFilters((current) => ({ ...current, [field]: value }));

  const resetForm = () => {
    setForm(defaultForm);
    setEditingId(null);
  };

  const refreshAll = async () => {
    const [nextSupervisors, nextActivities] = await Promise.all([api.supervisors(), api.activityLogs()]);
    setSupervisors(nextSupervisors);
    setActivityData(nextActivities);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.username.trim()) return;
    if (editingId) await api.updateSupervisor(editingId, form);
    else await api.createSupervisor(form);
    await refreshAll();
    resetForm();
  };

  const startEdit = (supervisor) => {
    setEditingId(supervisor.id);
    setForm({
      name: supervisor.name || '',
      username: supervisor.username || '',
      password: '',
      status: supervisor.status || 'active',
    });
  };

  const deleteSupervisor = async (supervisor) => {
    if (!window.confirm(`Delete supervisor ${supervisor.username}?`)) return;
    await api.deleteSupervisor(supervisor.id);
    await refreshAll();
  };

  const metrics = useMemo(() => {
    const active = supervisors.filter((entry) => String(entry.status).toLowerCase() === 'active').length;
    const disabled = supervisors.filter((entry) => String(entry.status).toLowerCase() !== 'active').length;
    return { total: supervisors.length, active, disabled, recentActivity: filteredActivities.length };
  }, [filteredActivities.length, supervisors]);

  return (
    <div className="space-y-6 py-4 lg:py-6">
      <PageHeader
        breadcrumb="Admin"
        title="Supervisors"
        description="Create supervisor accounts, manage access, and review company activity."
        actions={
          <button type="button" onClick={refreshAll} className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-primary shadow-sm transition-colors hover:bg-gray-50">
            Refresh
          </button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Supervisors" value={loading ? '...' : metrics.total} helper="Company staff with invoice access" icon="supervisor_account" tone="accent" />
        <MetricCard label="Active" value={loading ? '...' : metrics.active} helper="Enabled accounts" icon="verified" tone="success" />
        <MetricCard label="Disabled" value={loading ? '...' : metrics.disabled} helper="Blocked or archived accounts" icon="block" tone="warning" />
        <MetricCard label="Filtered Activity" value={loading ? '...' : metrics.recentActivity} helper="Audit events in the table" icon="history" tone="neutral" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <section className="rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-primary">{editingId ? 'Edit Supervisor' : 'Create Supervisor'}</h2>
              <p className="text-sm text-gray-500">Add company staff who can create invoices.</p>
            </div>
            {editingId ? (
              <button type="button" onClick={resetForm} className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-semibold text-primary">
                Cancel Edit
              </button>
            ) : null}
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <label className="block space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Name</span>
              <input value={form.name} onChange={(event) => updateField('name', event.target.value)} className="w-full rounded-2xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="Supervisor name" />
            </label>
            <label className="block space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Username</span>
              <input value={form.username} onChange={(event) => updateField('username', event.target.value)} className="w-full rounded-2xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="username" />
            </label>
            <label className="block space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Password {editingId ? '(leave blank to keep current)' : ''}</span>
              <input type="password" value={form.password} onChange={(event) => updateField('password', event.target.value)} className="w-full rounded-2xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="Password" />
            </label>
            <label className="block space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Status</span>
              <select value={form.status} onChange={(event) => updateField('status', event.target.value)} className="w-full rounded-2xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-4 focus:ring-primary/10">
                <option value="active">Active</option>
                <option value="disabled">Disabled</option>
              </select>
            </label>
            <div className="flex flex-wrap gap-3">
              <button type="submit" className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-black/10 transition-transform hover:scale-[1.01]">
                {editingId ? 'Update Supervisor' : 'Create Supervisor'}
              </button>
              <button type="button" onClick={resetForm} className="rounded-xl border border-border bg-white px-5 py-3 text-sm font-bold text-primary">
                Reset
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-3xl border border-border bg-white p-4 shadow-sm lg:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-primary">Supervisor Activity</h2>
              <p className="text-sm text-gray-500">Admin audit view of actions performed in the workspace.</p>
            </div>
            <button type="button" onClick={() => setActivityFilters(defaultActivityFilters)} className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-semibold text-primary">
              Reset Filters
            </button>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <label className="block space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">Search</span>
              <input value={activityFilters.search} onChange={(event) => updateActivityFilter('search', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-2.5 text-sm outline-none focus:ring-4 focus:ring-primary/10" placeholder="User, action, summary" />
            </label>
            <label className="block space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">Actor Role</span>
              <select value={activityFilters.role} onChange={(event) => updateActivityFilter('role', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-2.5 text-sm outline-none focus:ring-4 focus:ring-primary/10">
                <option value="supervisor">Supervisors</option>
                <option value="admin">Admins</option>
                <option value="all">All roles</option>
              </select>
            </label>
            <label className="block space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">Action</span>
              <select value={activityFilters.action} onChange={(event) => updateActivityFilter('action', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-2.5 text-sm outline-none focus:ring-4 focus:ring-primary/10">
                <option value="all">All actions</option>
                {activityActions.map((action) => <option key={action} value={action}>{action}</option>)}
              </select>
            </label>
            <label className="block space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">Entity</span>
              <select value={activityFilters.entityType} onChange={(event) => updateActivityFilter('entityType', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-2.5 text-sm outline-none focus:ring-4 focus:ring-primary/10">
                <option value="all">All entities</option>
                {activityEntityTypes.map((entityType) => <option key={entityType} value={entityType}>{entityType}</option>)}
              </select>
            </label>
            <label className="block space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">From</span>
              <input type="date" value={activityFilters.dateFrom} onChange={(event) => updateActivityFilter('dateFrom', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-2.5 text-sm outline-none focus:ring-4 focus:ring-primary/10" />
            </label>
            <label className="block space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">To</span>
              <input type="date" value={activityFilters.dateTo} onChange={(event) => updateActivityFilter('dateTo', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-2.5 text-sm outline-none focus:ring-4 focus:ring-primary/10" />
            </label>
          </div>

          <div className="mt-5 overflow-hidden rounded-2xl border border-border">
            <div className="overflow-x-auto bg-surface-container-lowest/60 p-2">
              <table className="w-full min-w-[760px] border-separate border-spacing-y-2 text-left text-sm [&_tbody_tr>td]:bg-white [&_tbody_tr>td:first-child]:rounded-l-2xl [&_tbody_tr>td:last-child]:rounded-r-2xl [&_tbody_tr]:transition [&_tbody_tr]:duration-150 [&_tbody_tr:hover>td]:bg-surface-container-lowest/70">
                <thead className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Entity</th>
                    <th className="px-4 py-3">Summary</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredActivities.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-4 py-3 text-gray-600">{formatDateTime(entry.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-primary truncate" title={entry.userName || 'System'}>
                          {entry.userName || 'System'}
                          <span className="font-normal capitalize text-gray-500">{` • ${entry.userRole || '-'}`}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-700">{entry.action}</td>
                      <td className="px-4 py-3 text-gray-600">{entry.entityType || '-'}</td>
                      <td className="px-4 py-3 text-gray-700">{entry.summary || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!filteredActivities.length ? (
              <div className="border-t border-border bg-white p-6">
                <EmptyState title="No matching activity" description="Change the filters to view more audit events." />
              </div>
            ) : null}
          </div>
        </section>
      </div>

      {error ? (
        <EmptyState
          title="Supervisor data is unavailable"
          description={error}
          action={<button type="button" onClick={refreshAll} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white">Retry</button>}
        />
      ) : (
        <ResponsiveDataView
          title="Supervisor Accounts"
          description="Edit or remove company supervisors from one place."
          columns={[
            { key: 'name', label: 'Name' },
            { key: 'username', label: 'Username' },
            { key: 'status', label: 'Status' },
            { key: 'lastLoginAt', label: 'Last Login' },
            { key: 'actions', label: 'Actions', className: 'text-right' },
          ]}
          rows={supervisors}
          loading={loading}
          onRetry={refreshAll}
          emptyTitle="No supervisors created"
          emptyDescription="Add the first supervisor account using the form above."
          renderRow={(rows) => rows.map((supervisor) => (
            <tr key={supervisor.id}>
              <td className="px-6 py-4 font-semibold text-primary">{supervisor.name}</td>
              <td className="px-6 py-4 font-mono text-sm text-gray-500">{supervisor.username}</td>
              <td className="px-6 py-4 text-sm text-gray-600 capitalize">{supervisor.status}</td>
              <td className="px-6 py-4 text-sm text-gray-600">{formatDateTime(supervisor.lastLoginAt)}</td>
              <td className="px-6 py-4">
                <div className="flex justify-end gap-2">
                  <IconActionButton type="button" icon="edit" title="Edit" aria-label={`Edit ${supervisor.username}`} onClick={() => startEdit(supervisor)} />
                  <IconActionButton type="button" icon="delete" tone="danger" title="Delete" aria-label={`Delete ${supervisor.username}`} onClick={() => deleteSupervisor(supervisor)} />
                </div>
              </td>
            </tr>
          ))}
          renderMobileRow={(rows) => rows.map((supervisor) => (
            <article key={supervisor.id} className="rounded-2xl border border-border bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-primary">{supervisor.name}</div>
                  <div className="mt-1 text-xs font-mono text-gray-500">{supervisor.username}</div>
                </div>
                <span className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-700">{supervisor.status}</span>
              </div>
              <div className="mt-4 flex gap-2">
                <IconActionButton as="button" type="button" icon="edit" title="Edit" aria-label={`Edit ${supervisor.username}`} onClick={() => startEdit(supervisor)} />
                <IconActionButton as="button" type="button" icon="delete" tone="danger" title="Delete" aria-label={`Delete ${supervisor.username}`} onClick={() => deleteSupervisor(supervisor)} />
              </div>
            </article>
          ))}
          footer={<div className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">{supervisors.length} supervisors registered</div>}
        />
      )}
    </div>
  );
}
