import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Dashboard from './Dashboard.jsx';
import Inventory from './Inventory.jsx';

const container = document.getElementById('stockwise-dashboard');

if (!document.getElementById('dashboard-content').hidden) {
  createRoot(container).render(
    <BrowserRouter>
      <Routes>
        <Route path="/inventory" element={<Inventory />} />
        <Route path="*" element={<Dashboard />} />
      </Routes>
    </BrowserRouter>,
  );
}
