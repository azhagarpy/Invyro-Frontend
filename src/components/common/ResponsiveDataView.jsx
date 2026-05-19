import React from 'react';
import EmptyState from './EmptyState';
import LoadingState from './LoadingState';

export default function ResponsiveDataView({
  title,
  description,
  actions,
  columns = [],
  rows = [],
  loading = false,
  error = '',
  onRetry,
  renderRow,
  renderMobileRow,
  footer,
  emptyTitle = 'Nothing here yet',
  emptyDescription = 'Create your first record to get started.',
}) {
  return (
    <section className="rounded-3xl border border-border bg-white shadow-sm overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-border bg-gray-50/80 p-4 lg:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg lg:text-xl font-bold tracking-tight text-primary">{title}</h2>
          {description ? <p className="mt-1 text-sm text-gray-500">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>

      {error ? (
        <div className="p-6">
          <EmptyState
            title="We could not load this section"
            description={error}
            action={
              onRetry ? (
                <button onClick={onRetry} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white">
                  Try again
                </button>
              ) : null
            }
          />
        </div>
      ) : loading ? (
        <div className="p-4 lg:p-6">
          <LoadingState />
        </div>
      ) : rows.length === 0 ? (
        <div className="p-6">
          <EmptyState title={emptyTitle} description={emptyDescription} />
        </div>
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto">
            <div className="bg-surface-container-lowest/60 p-2">
              <table
                className="w-full border-separate border-spacing-y-2 text-left [&_tbody_tr>td]:bg-white [&_tbody_tr>td:first-child]:rounded-l-2xl [&_tbody_tr>td:last-child]:rounded-r-2xl [&_tbody_tr]:transition [&_tbody_tr]:duration-150 [&_tbody_tr:hover>td]:bg-surface-container-lowest/70 [&_tbody_td]:max-w-[280px] [&_tbody_td]:overflow-hidden [&_tbody_td]:text-ellipsis [&_tbody_td]:whitespace-nowrap"
              >
                <thead>
                  <tr>
                    {columns.map((column) => (
                    <th key={column.key} className={`px-6 py-4 text-[11px] font-bold uppercase tracking-[0.16em] text-gray-500 ${column.className || ''}`}>
                      {column.label}
                    </th>
                  ))}
                  </tr>
                </thead>
                <tbody>{renderRow(rows)}</tbody>
              </table>
            </div>
          </div>
          <div className="grid gap-4 p-4 md:hidden">{renderMobileRow(rows)}</div>
        </>
      )}

      {footer ? <div className="border-t border-border bg-gray-50 px-4 py-4 lg:px-6">{footer}</div> : null}
    </section>
  );
}
