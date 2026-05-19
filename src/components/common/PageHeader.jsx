import React from 'react';

export default function PageHeader({ breadcrumb, title, description, actions, compact = false }) {
  return (
    <div className={`flex flex-col gap-4 ${compact ? '' : 'mb-6 lg:mb-8'}`}>
      {breadcrumb ? <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-500">{breadcrumb}</div> : null}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl lg:text-4xl font-black tracking-tight text-primary">{title}</h1>
          {description ? <p className="mt-1 text-sm lg:text-base text-gray-500">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
      </div>
    </div>
  );
}
