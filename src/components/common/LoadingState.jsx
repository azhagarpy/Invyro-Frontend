import React from 'react';

export default function LoadingState({ rows = 4 }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="h-16 rounded-2xl bg-white border border-border shadow-sm" />
      ))}
    </div>
  );
}
