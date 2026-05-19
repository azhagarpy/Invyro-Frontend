import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { name: 'Home', path: '/', icon: 'home' },
  { name: 'Invoices', path: '/invoices', icon: 'receipt_long' },
  { name: 'Payments', path: '/payments', icon: 'payments' },
  { name: 'Create', path: '/invoice/new', icon: 'add_circle', isFab: true },
  { name: 'Buyers', path: '/buyers', icon: 'groups', adminOnly: true },
  { name: 'Terms', path: '/terms-conditions', icon: 'description', adminOnly: true },
  { name: 'Team', path: '/supervisors', icon: 'supervisor_account', adminOnly: true },
  { name: 'More', path: '/reports', icon: 'analytics' },
];

export default function BottomNav() {
  const { isAdmin } = useAuth();
  const items = navItems.filter((item) => !item.adminOnly || isAdmin);

  return (
    <nav className="fixed bottom-0 inset-x-0 bg-white/80 backdrop-blur-md border-t border-border pb-safe z-30">
      <div className="flex items-center justify-between px-2 h-16">
        {items.map((item) => {
          if (item.isFab) {
            return (
              <NavLink key={item.name} to={item.path} className="flex flex-col items-center justify-center flex-1 -mt-5">
                <div className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center shadow-lg shadow-black/10">
                  <span className="material-symbols-outlined text-[24px]">add</span>
                </div>
                <span className="text-[10px] font-medium text-primary mt-1">{item.name}</span>
              </NavLink>
            );
          }

          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center flex-1 ${isActive ? 'text-tertiary' : 'text-gray-400'}`
              }
            >
              {({ isActive }) => (
                <>
                  <div className={`px-4 py-1 rounded-full mb-1 transition-colors ${isActive ? 'bg-red-50' : ''}`}>
                    <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>
                      {item.icon}
                    </span>
                  </div>
                  <span className={`text-[10px] font-medium ${isActive ? 'font-semibold' : ''}`}>{item.name}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
