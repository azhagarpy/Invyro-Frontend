import React from 'react';

const toneClasses = {
  neutral: 'bg-white border-border text-primary',
  success: 'bg-green-50 border-green-100 text-green-700',
  warning: 'bg-amber-50 border-amber-100 text-amber-700',
  danger: 'bg-red-50 border-red-100 text-red-700',
  accent: 'bg-indigo-50 border-indigo-100 text-indigo-700',
};

export default function MetricCard({ label, value, helper, icon, tone = 'neutral' }) {
  return (
    <div className={`rounded-2xl border p-5 shadow-sm ${toneClasses[tone] || toneClasses.neutral}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-70">{label}</p>
          <div className="mt-2 text-2xl lg:text-3xl font-black tracking-tight">{value}</div>
          {helper ? <p className="mt-2 text-xs font-medium opacity-80">{helper}</p> : null}
        </div>
        {icon ? (
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/70">
            <span className="material-symbols-outlined text-[20px]">{icon}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
