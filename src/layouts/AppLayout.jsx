import React from 'react';
import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import MobileHeader from '../components/MobileHeader';
import BottomNav from '../components/BottomNav';
import SupplierDetailsModal from '../components/ui/SupplierDetailsModal';

export default function AppLayout() {
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);

  return (
    <div className="bg-background min-h-screen text-primary flex mx-auto shadow-2xl relative w-full overflow-hidden">
      
      {/* --- DESKTOP LAYOUT --- */}
      <div className="hidden lg:flex flex-row w-full h-screen">
        <Sidebar onOpenSupplierDetails={() => setSupplierModalOpen(true)} />
        <main className="flex-1 flex flex-col h-screen overflow-hidden bg-background">
          <TopBar onOpenSupplierDetails={() => setSupplierModalOpen(true)} />
          <div className="flex-1 overflow-y-auto px-8 pb-8">
            <Outlet />
          </div>
        </main>
      </div>

      {/* --- MOBILE LAYOUT --- */}
      <div className="flex lg:hidden flex-col w-full h-screen relative bg-surface">
        <MobileHeader onOpenSupplierDetails={() => setSupplierModalOpen(true)} />
        <main className="flex-1 overflow-y-auto pb-24 overflow-x-hidden pt-4 px-4 bg-background">
          <Outlet />
        </main>
        <BottomNav />
      </div>

      <SupplierDetailsModal isOpen={supplierModalOpen} onClose={() => setSupplierModalOpen(false)} />
    </div>
  );
}
