import React from 'react';

export default function EmptyState({
  title = 'No results',
  description = 'Try adjusting your search or filters.',
  action,
}) {
  return (
    <div className="bg-white border border-border rounded-2xl p-8 text-center shadow-sm">
      <div className="mx-auto w-12 h-12 rounded-2xl bg-gray-50 border border-border flex items-center justify-center text-gray-500">
        <span className="material-symbols-outlined">inbox</span>
      </div>
      <h3 className="mt-4 text-sm font-bold text-primary">{title}</h3>
      <p className="mt-1 text-xs text-gray-500 font-medium">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

