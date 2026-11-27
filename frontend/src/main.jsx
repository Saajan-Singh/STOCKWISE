import React from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, useMatch, useSearchParams } from 'react-router-dom';
import Dashboard from './Dashboard.jsx';
import Inventory from './Inventory.jsx';
import Sidebar, { sidebarSections } from './components/Sidebar.jsx';
import { PanelHeader } from './components/dashboard/PanelControls.jsx';
import styles from './components/dashboard/dashboard.module.css';
import { mockDashboardData } from './data/mockDashboardData.js';

const sidebarMount = document.getElementById('stockwise-sidebar');
const hasSession = !document.getElementById('dashboard-content').hidden;
const user = hasSession ? { name: sidebarMount.dataset.ownerName, email: sidebarMount.dataset.email } : undefined;

function SectionPage({ section, shipments }) {
  return (
    <div className={styles.dashboard}>
      <section className={styles.panel} aria-labelledby="section-heading">
        <PanelHeader id="section-heading" title={section.label} icon={section.icon} />
        {section.id === 'shipments' ? (
          <ul className={styles.activityFeed}>
            {shipments.map(shipment => (
              <li key={shipment.id} data-tone={shipment.tone}>
                <span className={styles.eventTime}>{shipment.time}</span>
                <div>
                  <p>{shipment.title} · <strong className={styles.eventHighlight}>{shipment.highlight}</strong></p>
                  <small>{shipment.detail}</small>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.panelFooter}>{section.label} will be available here.</p>
        )}
      </section>
    </div>
  );
}

function App({ summary }) {
  const [params] = useSearchParams();
  const section = sidebarSections.get(params.get('section'));
  const isInventory = useMatch('/inventory');
  const shipments = summary?.feeds.shipments ?? [];

  const sidebar = createPortal(
    <Sidebar
      storeName={sidebarMount.dataset.storeName}
      activePage={isInventory ? 'inventory' : section?.id ?? 'dashboard'}
      inventory={summary?.inventory}
      activeShipments={shipments.filter(shipment => shipment.active).length}
      user={user}
    />,
    sidebarMount,
  );

  return (
    <>
      {sidebar}
      {summary && (
        <Routes>
          <Route path="/inventory" element={<Inventory items={summary.inventory} />} />
          <Route
            path="*"
            element={section ? <SectionPage section={section} shipments={shipments} /> : <Dashboard summary={summary} />}
          />
        </Routes>
      )}
    </>
  );
}

createRoot(document.getElementById('stockwise-dashboard')).render(
  <BrowserRouter>
    <App summary={hasSession ? mockDashboardData : undefined} />
  </BrowserRouter>,
);
