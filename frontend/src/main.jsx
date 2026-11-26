import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import Dashboard from './Dashboard.jsx';

const container = document.getElementById('stockwise-dashboard');

if (!document.getElementById('dashboard-content').hidden) {
  createRoot(container).render(
    <BrowserRouter>
      <Dashboard />
    </BrowserRouter>,
  );
}
