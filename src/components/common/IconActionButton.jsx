import React from 'react';

export default function IconActionButton({ as: Component = 'button', icon, tone = 'default', className = '', ...props }) {
  const toneClass =
    tone === 'danger'
      ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
      : 'border-border bg-white text-primary hover:bg-gray-50';

  return (
    <Component
      {...props}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border text-sm shadow-sm transition-colors ${toneClass} ${className}`}
    >
      <span className="material-symbols-outlined text-[18px] leading-none">{icon}</span>
    </Component>
  );
}

