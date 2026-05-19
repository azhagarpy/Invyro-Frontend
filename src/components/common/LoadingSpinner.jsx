import React from 'react';

export default function LoadingSpinner({ label = 'Loading…', size = 'md' }) {
  const dims = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-8 w-8' : 'h-6 w-6';
  return (
    <div className="flex items-center gap-3 text-sm text-gray-500">
      <div className={`animate-spin rounded-full border-2 border-border border-t-primary ${dims}`} aria-hidden="true" />
      <span className="font-medium">{label}</span>
    </div>
  );
}

