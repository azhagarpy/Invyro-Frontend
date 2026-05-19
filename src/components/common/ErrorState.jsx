import React from 'react';

export default function ErrorState({ title = 'Something went wrong', error, onRetry }) {
  const message =
    (error && typeof error === 'object' && (error.message || error.toString?.())) ||
    'Unexpected error';

  return (
    <div className="bg-white border border-border rounded-2xl p-8 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center text-error">
          <span className="material-symbols-outlined">error</span>
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-bold text-primary">{title}</h3>
          <p className="mt-1 text-xs text-gray-500 font-medium">{message}</p>
          {onRetry ? (
            <button
              onClick={onRetry}
              className="mt-4 px-4 py-2 bg-primary text-white rounded-lg text-xs font-bold shadow-sm active:scale-95 transition-transform"
            >
              Retry
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

