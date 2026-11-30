import React from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, useMatch, useSearchParams } from 'react-router-dom';
import Dashboard, { useDashboardSummary } from './Dashboard.jsx';
import Inventory from './Inventory.jsx';
import Sales from './pages/Sales.jsx';
import Sidebar, { sidebarSections } from './components/Sidebar.jsx';
import { PanelHeader, RequestError } from './components/dashboard/PanelControls.jsx';
import styles from './components/dashboard/dashboard.module.css';
import { getShipments } from './services/api.js';
import useApiData from './services/useApiData.js';

const sidebarMount = document.getElementById('stockwise-sidebar');
const hasSession = Boolean(localStorage.getItem('token'));
const user = hasSession ? {
  name: localStorage.getItem('loggedInOwnerName'),
  email: localStorage.getItem('loggedInEmail'),
} : undefined;

const loadShipments = signal => getShipments({ signal });

function ShipmentsSection() {
  const { data: shipments, error, refresh } = useApiData(loadShipments);

  return (
    <>
      {error && <RequestError message="Could not load shipments." onRetry={refresh} />}
      {!shipments && !error && <p className={styles.panelFooter} role="status">Loading shipments…</p>}
      {shipments?.length === 0 && <p className={styles.panelFooter}>No shipments yet.</p>}
      {shipments?.length > 0 && (
        <ul className={styles.activityFeed}>
          {shipments.map(shipment => (
            <li key={shipment._id} data-tone={shipment.status === 'received' ? 'healthy' : 'reorder'}>
              <time className={styles.eventTime} dateTime={shipment.expectedDate}>{shipment.expectedDate}</time>
              <div>
                <p>{shipment.shipmentCode} · <strong className={styles.eventHighlight}>{shipment.quantity}× {shipment.item?.name ?? 'item'}</strong></p>
                <small>{shipment.supplierName} · {shipment.status === 'received' ? 'Received' : 'In transit'}</small>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function SectionPage({ section }) {
  return (
    <div className={styles.dashboard}>
      <section className={styles.panel} aria-labelledby="section-heading">
        <PanelHeader id="section-heading" title={section.label} icon={section.icon} />
        {section.id === 'shipments' ? (
          <ShipmentsSection />
        ) : (
          <p className={styles.panelFooter}>{section.label} will be available here.</p>
        )}
      </section>
    </div>
  );
}

function App() {
  const [params] = useSearchParams();
  const section = sidebarSections.get(params.get('section'));
  const isInventory = useMatch('/inventory');
  const isSales = useMatch('/sales');
  const dashboard = useDashboardSummary(hasSession);

  const sidebar = createPortal(
    <Sidebar
      storeName={sidebarMount.dataset.storeName}
      activePage={isInventory ? 'inventory' : isSales ? 'sales' : section?.id ?? 'dashboard'}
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
