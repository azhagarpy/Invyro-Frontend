import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';

import Dashboard from './pages/Dashboard';
import Invoices from './pages/Invoices';
import Buyers from './pages/Buyers';
import Items from './pages/Items';
import Reports from './pages/Reports';
import Payments from './pages/Payments';
import CreateInvoice from './pages/CreateInvoice';
import TermsConditions from './pages/TermsConditions';
import Login from './pages/Login';
import Supervisors from './pages/Supervisors';
import { Navigate } from 'react-router-dom';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="invoices" element={<Invoices />} />
            <Route path="payments" element={<Payments />} />
            <Route path="items" element={<Items />} />
            <Route path="reports" element={<Reports />} />
            <Route path="invoice/new" element={<CreateInvoice />} />
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="buyers" element={<Buyers />} />
              <Route path="supervisors" element={<Supervisors />} />
              <Route path="terms-conditions" element={<TermsConditions />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
