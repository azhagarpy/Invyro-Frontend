import React from 'react';

const STYLES = {
  paid: 'bg-green-100 text-green-700',
  pending: 'bg-yellow-100 text-yellow-700',
  overdue: 'bg-red-100 text-red-700',
  active: 'bg-green-50 text-green-700 border border-green-200',
  inactive: 'bg-gray-100 text-gray-600',
  'on hold': 'bg-yellow-50 text-yellow-700 border border-yellow-200',
};

export default function StatusPill({ value }) {
  const label = (value || '').toString();
  const key = label.trim().toLowerCase();
  const className = STYLES[key] || 'bg-gray-100 text-gray-700';
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center w-fit gap-1 ${className}`}>
      <span className="w-1 h-1 rounded-full bg-current opacity-60" />
      {label || 'Unknown'}
    </span>
  );
}

