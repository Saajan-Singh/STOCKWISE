import React from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, useMatch, useSearchParams } from 'react-router-dom';
import Dashboard, { useDashboardSummary } from './Dashboard.jsx';
import Inventory from './Inventory.jsx';
import Reports from './pages/Reports.jsx';
import Sales from './pages/Sales.jsx';
import Shipments from './pages/Shipments.jsx';
import Sidebar, { sidebarSections } from './components/Sidebar.jsx';
import { PanelHeader } from './components/dashboard/PanelControls.jsx';
import styles from './components/dashboard/dashboard.module.css';

const sidebarMount = document.getElementById('stockwise-sidebar');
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
  const isInventory = useMatch('/inventory');
  const isSales = useMatch('/sales');
  const isReports = useMatch('/reports');
  const dashboard = useDashboardSummary(hasSession);

  const sidebar = createPortal(
    <Sidebar
      storeName={sidebarMount.dataset.storeName}
      activePage={isInventory ? 'inventory' : isSales ? 'sales' : isReports ? 'reports' : section?.id ?? 'dashboard'}
      counts={dashboard.summary?.sidebarCounts}
      user={user}
    />,
    sidebarMount,
  );

  return (
    <>
      {sidebar}
      {hasSession && (
        <Routes>
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/sales" element={<Sales />} />
          <Route path="/reports" element={<Reports />} />
          <Route
            path="*"
            element={section ? <SectionPage section={section} /> : <Dashboard {...dashboard} />}
          />
        </Routes>
      )}
    </>
  );
}

createRoot(document.getElementById('stockwise-dashboard')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
