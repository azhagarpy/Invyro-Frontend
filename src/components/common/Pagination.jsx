import React from 'react';

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

export default function Pagination({ meta, onPageChange }) {
  const page = Number(meta?.page || 1);
  const pageSize = Number(meta?.pageSize || 10);
  const total = Number(meta?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));

  const canPrev = page > 1;
  const canNext = page < totalPages;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  const windowSize = 5;
  const half = Math.floor(windowSize / 2);
  const startPage = clamp(page - half, 1, Math.max(1, totalPages - windowSize + 1));
  const pages = Array.from({ length: Math.min(windowSize, totalPages) }, (_, i) => startPage + i);

  return (
    <div className="px-6 py-4 flex items-center justify-between bg-gray-50 border-t border-border">
      <p className="text-xs font-bold text-gray-500 uppercase tracking-tighter">
        Showing {total === 0 ? 0 : start}-{end} of {total}
      </p>
      <div className="flex items-center gap-1">
        <button
          className="p-2 rounded hover:bg-gray-200 transition-colors text-gray-500 disabled:opacity-40 disabled:hover:bg-transparent"
          onClick={() => onPageChange(page - 1)}
          disabled={!canPrev}
          aria-label="Previous page"
        >
          <span className="material-symbols-outlined text-sm">chevron_left</span>
        </button>
        {pages.map((p) => (
          <button
            key={p}
            className={
              p === page
                ? 'w-8 h-8 rounded flex items-center justify-center bg-primary text-white text-xs font-black'
                : 'w-8 h-8 rounded flex items-center justify-center text-gray-500 hover:bg-gray-200 text-xs font-bold'
            }
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ))}
        <button
          className="p-2 rounded hover:bg-gray-200 transition-colors text-gray-500 disabled:opacity-40 disabled:hover:bg-transparent"
          onClick={() => onPageChange(page + 1)}
          disabled={!canNext}
          aria-label="Next page"
        >
          <span className="material-symbols-outlined text-sm">chevron_right</span>
        </button>
      </div>
    </div>
  );
}

