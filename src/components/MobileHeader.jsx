import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function MobileHeader({ onOpenSupplierDetails }) {
  const { user, logout } = useAuth();

  return (
    <header className="h-16 px-4 flex items-center justify-between sticky top-0 bg-background/80 backdrop-blur-lg z-20 border-b border-border">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-primary text-white flex items-center justify-center font-black text-sm">
          AM
        </div>
        <div>
          <h1 className="font-headline font-bold text-sm text-primary tracking-tight leading-none">Azhagar MBKA</h1>
          <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wide capitalize">{user?.role || 'guest'}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button onClick={onOpenSupplierDetails} className="text-gray-600">
          <span className="material-symbols-outlined text-[24px]">settings</span>
        </button>
        <button className="text-gray-600">
          <span className="material-symbols-outlined text-[24px]">search</span>
        </button>
        <button onClick={logout} className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-semibold text-primary">
          Logout
        </button>
      </div>
    </header>
  );
}
