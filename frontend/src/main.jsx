import React from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, useMatch, useSearchParams } from 'react-router-dom';
import Dashboard, { useDashboardSummary } from './Dashboard.jsx';
import Inventory from './Inventory.jsx';
import Reports from './pages/Reports.jsx';
import Sales from './pages/Sales.jsx';
import Shipments from './pages/Shipments.jsx';
import Suppliers from './pages/Suppliers.jsx';
import AddItemSupplierField from './components/AddItemSupplierField.jsx';
import Sidebar, { sidebarSections } from './components/Sidebar.jsx';
import { PanelHeader } from './components/dashboard/PanelControls.jsx';
import styles from './components/dashboard/dashboard.module.css';

const sidebarMount = document.getElementById('stockwise-sidebar');
const routedSections = new Set(['inventory', 'sales', 'reports', 'suppliers']);
const hasSession = Boolean(localStorage.getItem('token'));
const user = hasSession ? {
  name: localStorage.getItem('loggedInOwnerName'),
  email: localStorage.getItem('loggedInEmail'),
} : undefined;

function SectionPage({ section }) {
  if (section.id === 'shipments') return <Shipments />;

  return (
    <div className={styles.dashboard}>
      <section className={styles.panel} aria-labelledby="section-heading">
        <PanelHeader id="section-heading" title={section.label} icon={section.icon} />
        <p className={styles.panelFooter}>{section.label} will be available here.</p>
      </section>
    </div>
  );
}

function App() {
  const [params] = useSearchParams();
  const section = sidebarSections.get(params.get('section'));
  const routePage = useMatch('/:page')?.params.page.toLowerCase();
  const activePage = routedSections.has(routePage) ? routePage : (section?.id ?? 'dashboard');
  const dashboard = useDashboardSummary(hasSession);

  const sidebar = createPortal(
    <Sidebar
      storeName={sidebarMount.dataset.storeName}
      activePage={activePage}
      counts={dashboard.summary?.sidebarCounts}
      user={user}
    />,
    sidebarMount,
  );

  return (
    <>
      {sidebar}
      {hasSession && (
        <>
          <AddItemSupplierField />
          <Routes>
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/sales" element={<Sales />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/suppliers" element={<Suppliers />} />
            <Route
              path="*"
              element={section ? <SectionPage section={section} /> : <Dashboard {...dashboard} />}
            />
          </Routes>
        </>
      )}
    </>
  );
}

createRoot(document.getElementById('stockwise-dashboard')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
