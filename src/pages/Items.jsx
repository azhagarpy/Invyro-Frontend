import React, { useMemo, useState } from 'react';
import AddItemModal from '../components/ui/AddItemModal';
import EmptyState from '../components/common/EmptyState';
import MetricCard from '../components/common/MetricCard';
import PageHeader from '../components/common/PageHeader';
import ResponsiveDataView from '../components/common/ResponsiveDataView';
import IconActionButton from '../components/common/IconActionButton';
import { api } from '../services/api';
import { downloadCsv, formatCurrency } from '../utils/export';
import { useResource } from '../hooks/useResource';

function itemStatusTone(status) {
  switch (String(status || '').toLowerCase()) {
    case 'low_stock':
      return 'danger';
    case 'inactive':
      return 'neutral';
    default:
      return 'success';
  }
}

export default function Items() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const params = useMemo(() => ({
    search,
    category,
    lowStock: lowStockOnly ? 'true' : '',
  }), [category, lowStockOnly, search]);

  const { data, loading, error, setData } = useResource(() => api.listItems(params), [params]);

  const items = useMemo(() => data ?? [], [data]);
  const totals = useMemo(() => {
    const totalValue = items.reduce((sum, item) => sum + item.stock * item.salePrice, 0);
    const lowStock = items.filter((item) => item.stock <= item.lowStockLevel).length;
    const categories = new Set(items.map((item) => item.category).filter(Boolean)).size;
    return {
      total: items.length,
      lowStock,
      inventoryValue: totalValue,
      categories,
    };
  }, [items]);

  const refresh = async () => {
    const result = await api.listItems(params);
    setData(result);
  };

  const saveItem = async (payload) => {
    if (editingItem?.id) {
      await api.updateItem(editingItem.id, payload);
    } else {
      await api.createItem(payload);
    }
    await refresh();
    setEditingItem(null);
    setModalOpen(false);
  };

  const columns = [
    { key: 'name', label: 'Item' },
    { key: 'sku', label: 'SKU' },
    { key: 'category', label: 'Category' },
    { key: 'stock', label: 'Stock' },
    { key: 'salePrice', label: 'Sale Price', className: 'text-right' },
    { key: 'status', label: 'Status' },
    { key: 'actions', label: 'Actions', className: 'text-right' },
  ];

  const exportRows = items.map((item) => ({
    name: item.name,
    sku: item.sku,
    category: item.category,
    stock: item.stock,
    unit: item.unit,
    salePrice: item.salePrice,
    status: item.status,
  }));

  return (
    <div className="space-y-6 py-4 lg:py-6">
      <PageHeader
        breadcrumb="Inventory"
        title="Items & Inventory"
        description="Track goods and services with live stock counts from SQLite."
        actions={
          <>
            <button onClick={() => downloadCsv('items.csv', exportRows)} className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-primary shadow-sm transition-colors hover:bg-gray-50">
              Export CSV
            </button>
            <button onClick={() => { setEditingItem(null); setModalOpen(true); }} className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-black/10 transition-transform hover:scale-[1.01]">
              Add New Item
            </button>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Items" value={loading ? '...' : totals.total} helper="Active products and services" icon="inventory_2" tone="accent" />
        <MetricCard label="Low Stock" value={loading ? '...' : totals.lowStock} helper="Below the configured threshold" icon="error" tone="danger" />
        <MetricCard label="Inventory Value" value={loading ? '...' : formatCurrency(totals.inventoryValue)} helper="Based on sale price and stock" icon="trending_up" tone="neutral" />
        <MetricCard label="Categories" value={loading ? '...' : totals.categories} helper="Unique product categories" icon="category" tone="success" />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm lg:flex-row lg:items-end">
        <label className="flex-1 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Search</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search items, SKU, or category" className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
        </label>
        <label className="space-y-2 lg:w-56">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Category</span>
          <input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="All categories" className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" />
        </label>
        <label className="flex items-center gap-3 rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm font-semibold text-primary">
          <input type="checkbox" checked={lowStockOnly} onChange={(event) => setLowStockOnly(event.target.checked)} />
          Low stock only
        </label>
        <button
          onClick={() => {
            setSearch('');
            setCategory('');
            setLowStockOnly(false);
          }}
          className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50"
        >
          Clear Filters
        </button>
      </div>

      {error ? (
        <EmptyState
          title="Inventory could not be loaded"
          description={error}
          action={
            <button onClick={refresh} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white">
              Retry
            </button>
          }
        />
      ) : (
        <ResponsiveDataView
          title="Inventory Records"
          description="Create, edit, and remove items directly from the API."
          columns={columns}
          rows={items}
          loading={loading}
          onRetry={refresh}
          emptyTitle="No inventory records"
          emptyDescription="Adjust the filters or add a new item."
          renderRow={(rows) =>
            rows.map((item) => (
              <tr key={item.id}>
                <td className="px-6 py-4">
                  <div className="font-semibold text-primary truncate" title={item.name}>
                    {item.name}
                    {item.description || item.itemType ? (
                      <span className="font-normal text-gray-500">{` • ${item.description || item.itemType}`}</span>
                    ) : null}
                  </div>
                </td>
                <td className="px-6 py-4 font-mono text-sm text-gray-500">{item.sku}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{item.category}</td>
                <td className="px-6 py-4 text-sm font-semibold text-primary">
                  {item.stock} {item.unit}
                </td>
                <td className="px-6 py-4 text-right text-sm font-black text-primary">{formatCurrency(item.salePrice)}</td>
                <td className="px-6 py-4">
                  <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold capitalize ${itemStatusTone(item.status) === 'danger' ? 'border-red-200 bg-red-50 text-red-700' : itemStatusTone(item.status) === 'success' ? 'border-green-200 bg-green-50 text-green-700' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                    {item.status.replaceAll('_', ' ')}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <IconActionButton
                      type="button"
                      icon="edit"
                      title="Edit"
                      aria-label={`Edit ${item.name}`}
                      onClick={() => {
                        setEditingItem(item);
                        setModalOpen(true);
                      }}
                    />
                    <IconActionButton
                      type="button"
                      icon="delete"
                      tone="danger"
                      title="Delete"
                      aria-label={`Delete ${item.name}`}
                      onClick={async () => {
                        if (window.confirm(`Delete ${item.name}?`)) {
                          await api.deleteItem(item.id);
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
            rows.map((item) => (
              <article key={item.id} className="rounded-2xl border border-border bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-primary">{item.name}</div>
                    <div className="mt-1 font-mono text-xs text-gray-500">{item.sku}</div>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${itemStatusTone(item.status) === 'danger' ? 'border-red-200 bg-red-50 text-red-700' : itemStatusTone(item.status) === 'success' ? 'border-green-200 bg-green-50 text-green-700' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                    {item.status.replaceAll('_', ' ')}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-gray-50 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Stock</div>
                    <div className="mt-1 font-semibold text-primary">
                      {item.stock} {item.unit}
                    </div>
                  </div>
                  <div className="rounded-xl bg-gray-50 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Price</div>
                    <div className="mt-1 font-black text-primary">{formatCurrency(item.salePrice)}</div>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <IconActionButton
                    as="button"
                    type="button"
                    icon="edit"
                    title="Edit"
                    aria-label={`Edit ${item.name}`}
                    onClick={() => {
                      setEditingItem(item);
                      setModalOpen(true);
                    }}
                  />
                  <IconActionButton
                    as="button"
                    type="button"
                    icon="delete"
                    tone="danger"
                    title="Delete"
                    aria-label={`Delete ${item.name}`}
                    onClick={async () => {
                      if (window.confirm(`Delete ${item.name}?`)) {
                        await api.deleteItem(item.id);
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
              <span>{items.length} items shown</span>
              <span>Synced from SQLite</span>
            </div>
          }
        />
      )}

      <AddItemModal
        isOpen={modalOpen}
        initialData={editingItem}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onSave={saveItem}
      />
    </div>
  );
}
