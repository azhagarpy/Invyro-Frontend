import React, { useEffect, useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { name: 'Dashboard', path: '/', icon: 'dashboard' },
  { name: 'Invoices', path: '/invoices', icon: 'receipt_long' },
  { name: 'Payment Records', path: '/payments', icon: 'payments' },
  { name: 'Buyers', path: '/buyers', icon: 'groups', adminOnly: true },
  { name: 'Items & Inventory', path: '/items', icon: 'inventory_2' },
  { name: 'Terms & Conditions', path: '/terms-conditions', icon: 'description', adminOnly: true },
  { name: 'Reports', path: '/reports', icon: 'bar_chart' },
  { name: 'Supervisors', path: '/supervisors', icon: 'supervisor_account', adminOnly: true },
];

export default function Sidebar({ onOpenSupplierDetails }) {
  const { user, logout, isAdmin } = useAuth();
  const items = navItems.filter((item) => !item.adminOnly || isAdmin);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('sidebarCollapsed');
      if (saved === '1') setCollapsed(true);
    } catch {
      // Ignore storage errors (private mode / blocked storage).
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('sidebarCollapsed', collapsed ? '1' : '0');
    } catch {
      // Ignore storage errors.
    }
  }, [collapsed]);

  const initials = useMemo(() => {
    const name = String(user?.name || user?.username || 'User').trim();
    if (!name) return 'U';
    const parts = name.split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] || 'U';
    const last = parts.length > 1 ? parts[parts.length - 1]?.[0] : '';
    return (first + last).toUpperCase();
  }, [user?.name, user?.username]);

  return (
    <aside
      className={`relative bg-surface h-full flex flex-col border-r border-border transition-[width] duration-200 ease-out ${collapsed ? 'w-20 px-3 py-4' : 'w-72 px-4 py-6'}`}
    >
      {/* Brand */}
      <div className={`mb-6 flex items-center ${collapsed ? 'justify-center' : 'justify-between'} gap-3`}>
        <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-10 h-10 rounded-2xl bg-primary text-white flex items-center justify-center font-black shadow-lg shadow-black/10">
            AM
          </div>
          {!collapsed ? (
            <div>
              <h1 className="font-headline font-bold text-sm tracking-tight text-primary">Azhagar MBKA</h1>
              <p className="text-[10px] text-gray-500 font-semibold tracking-wider uppercase">Invoice Operations</p>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          className={`flex h-10 w-10 items-center justify-center rounded-2xl border border-border bg-white text-primary shadow-sm transition-colors hover:bg-gray-50 ${collapsed ? 'absolute left-3 top-4' : ''}`}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <span className="material-symbols-outlined text-[20px]">{collapsed ? 'chevron_right' : 'chevron_left'}</span>
        </button>
      </div>


      {/* Navigation */}
      <nav className="flex-1 space-y-1">
        {items.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center ${collapsed ? 'justify-center' : ''} gap-3 px-3 py-2.5 rounded-xl transition-all ${isActive
                ? 'bg-surface-container-low text-primary font-semibold translate-x-1'
                : 'text-gray-500 hover:bg-surface-container-low hover:text-primary'
              }`
            }
            title={collapsed ? item.name : undefined}
          >
            <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
            {!collapsed ? <span className="text-sm">{item.name}</span> : null}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Actions */}
      <div className="mt-auto space-y-1 pt-4 border-t border-border">
        <button
          onClick={onOpenSupplierDetails}
          className={`flex items-center ${collapsed ? 'justify-center' : ''} gap-3 px-3 py-2.5 rounded-xl text-gray-500 hover:bg-surface-container-low w-full transition-colors`}
          title={collapsed ? 'Supplier Details' : undefined}
        >
          <span className="material-symbols-outlined text-[20px]">settings</span>
          {!collapsed ? <span className="text-sm">Supplier Details</span> : null}
        </button>
        <button
          className={`flex items-center ${collapsed ? 'justify-center' : ''} gap-3 px-3 py-2.5 rounded-xl text-gray-500 hover:bg-surface-container-low w-full transition-colors`}
          title={collapsed ? 'Support' : undefined}
          type="button"
        >
          <span className="material-symbols-outlined text-[20px]">headset_mic</span>
          {!collapsed ? <span className="text-sm">Support</span> : null}
        </button>
        <div className={`mt-2 rounded-2xl bg-surface-container-low ${collapsed ? 'px-2 py-3' : 'px-4 py-3'}`}>
          {collapsed ? (
            <div className="flex flex-col items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-primary font-black shadow-sm" title={user?.name || 'User'}>
                {initials}
              </div>
              <button
                type="button"
                onClick={logout}
                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-border bg-white text-primary shadow-sm hover:bg-gray-50"
                title="Logout"
                aria-label="Logout"
              >
                <span className="material-symbols-outlined text-[20px]">logout</span>
              </button>
            </div>
          ) : (
            <>
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">Signed in as</div>
              <div className="mt-1 text-sm font-bold text-primary">{user?.name || 'Unknown User'}</div>
              <div className="text-xs text-gray-500 capitalize">{user?.role || 'guest'}</div>
              <button onClick={logout} className="mt-3 w-full rounded-xl border border-border bg-white px-3 py-2 text-sm font-semibold text-primary hover:bg-gray-50">
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
