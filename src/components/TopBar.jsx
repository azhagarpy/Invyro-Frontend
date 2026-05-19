import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function TopBar({ onOpenSupplierDetails }) {
  const { user, logout } = useAuth();

  return (
    <header className="h-16 px-8 flex items-center justify-between sticky top-0 bg-background z-20 border-b border-border">
      <div className="flex-1 max-w-xl">
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[20px]">search</span>
          <input 
            type="text" 
            placeholder="Search invoices, buyers, or items... (Cmd+K)" 
            className="w-full pl-10 pr-4 py-2 bg-surface rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-border transition-shadow placeholder-gray-400 shadow-sm"
          />
        </div>
      </div>
      <div className="flex items-center gap-4">
        <button onClick={onOpenSupplierDetails} className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-gray-50">
          Company Details
        </button>
        <button className="relative p-2 text-gray-500 hover:text-primary transition-colors hover:bg-surface-container-low rounded-lg">
          <span className="material-symbols-outlined text-[24px]">notifications</span>
          <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full border-2 border-background"></span>
        </button>
        <div className="w-px h-6 bg-border mx-2"></div>
      </div>
    </header>
  );
}
