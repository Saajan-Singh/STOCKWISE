import { useCallback, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useDashboardSummary } from '../Dashboard.jsx';
import { getItems } from '../services/api.js';
import useApiData from '../services/useApiData.js';
import BrandLink from './BrandLink.jsx';
import GaugeStrip from './GaugeStrip.jsx';
import Sidebar from './Sidebar.jsx';
import { AddItemDialog, LogSaleDialog } from './WorkspaceForms.jsx';
import { Icon } from './dashboard/PanelControls.jsx';
import '../styles/Workspace.css';

const loadItems = signal => getItems({ signal });

export default function WorkspaceLayout({ session, onLogout }) {
  const dashboard = useDashboardSummary();
  const items = useApiData(loadItems);
  const { refresh } = items;
  const [form, setForm] = useState(null);
  const closeForm = useCallback(() => setForm(null), []);

  return (
    <div className="workspace">
      <header className="navbar">
        <BrandLink className="navbar__brand" />
        <nav className="navbar__actions" aria-label="Dashboard actions">
          <button className="btn-action" type="button" onClick={() => setForm('item')}>
            <Icon name="add" />
            <span>Add Item</span>
          </button>
          <button className="btn-action" type="button" onClick={() => {
            if (items.error) refresh();
            setForm('sale');
          }}>
            <Icon name="add_shopping_cart" />
            <span>Log Sale</span>
          </button>
          <div className="navbar__divider" aria-hidden="true" />
          <span className="navbar__user-label" aria-live="polite">{session.name || 'Operator'}</span>
          <button className="btn-logout" type="button" onClick={onLogout}>
            <span className="material-symbols-outlined btn-logout__icon" aria-hidden="true">logout</span>
            Log Out
          </button>
        </nav>
      </header>
      <div className="dashboard-layout">
        <aside className="sidebar" aria-label="Warehouse sidebar">
          <Sidebar storeName={session.businessName} counts={dashboard.summary?.sidebarCounts} user={session} />
        </aside>
        <main className="dashboard-main">
          <div className="dashboard-main__scroll">
            <div className="dashboard-main__inner">
              <div id="dashboard-content">
                <div id="stockwise-dashboard"><Outlet context={dashboard} /></div>
              </div>
            </div>
          </div>
        </main>
      </div>
      <GaugeStrip />
      {form === 'item' && <AddItemDialog onClose={closeForm} />}
      {form === 'sale' && <LogSaleDialog onClose={closeForm} items={items} />}
    </div>
  );
}
