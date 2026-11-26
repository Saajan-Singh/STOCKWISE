import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useMatch } from 'react-router-dom';
import InventoryHealthCard from './components/dashboard/InventoryHealthCard.jsx';
import KpiStrip from './components/dashboard/KpiStrip.jsx';
import PriorityWatchlist from './components/dashboard/PriorityWatchlist.jsx';
import RecentActivityCard from './components/dashboard/RecentActivityCard.jsx';
import styles from './components/dashboard/dashboard.module.css';
import { mockDashboardData } from './data/mockDashboardData.js';

const StockMovementChart = lazy(() => import('./components/dashboard/StockMovementChart.jsx'));

function RestockDraft({ items, onClose, onCreate }) {
  const dialog = useRef(null);

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  return (
    <dialog className={styles.restockDialog} ref={dialog} aria-labelledby="restock-heading" onClose={onClose}>
      <h2 id="restock-heading">Restock order draft</h2>
      <ul>
        {items.map(item => <li key={item.sku}><span>{item.name} <small>{item.sku}</small></span><strong>{item.orderQty} {item.unit}</strong></li>)}
      </ul>
      <p>Save this draft to the dashboard activity feed for this session.</p>
      <div className={styles.dialogActions}>
        <button type="button" onClick={() => dialog.current.close()}>Cancel</button>
        <button type="button" className={styles.darkButton} onClick={() => {
          dialog.current.close();
          onCreate(items);
        }}>Save draft</button>
      </div>
    </dialog>
  );
}

export default function Dashboard({ summary = mockDashboardData }) {
  const isInventory = Boolean(useMatch('/inventory'));
  const [restockItems, setRestockItems] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const { inventory, prioritySkus, inventoryValue, salesToday, movement, riskBuffer, feeds } = summary;
  const counts = useMemo(() => {
    const result = { healthy: 0, reorder: 0, critical: 0, noData: 0 };
    inventory.forEach(item => { result[item.status] += 1; });
    return result;
  }, [inventory]);
  const criticalItems = useMemo(() => inventory.filter(item => item.status === 'critical'), [inventory]);
  const closeDraft = () => setRestockItems([]);

  function saveDraft(items) {
    const draft = {
      id: `draft-${Date.now()}`,
      time: 'Just now',
      title: 'Restock draft saved',
      detail: items.map(item => `${item.orderQty} ${item.unit} · ${item.sku}`).join(' / '),
      tone: 'reorder',
    };
    setDrafts(previous => [draft, ...previous]);
    closeDraft();
  }

  return (
    <div className={styles.dashboard}>
      {!isInventory && (
        <>
          <KpiStrip value={inventoryValue} sales={salesToday} counts={counts} criticalItems={criticalItems} />
          <div className={styles.movementGrid}>
            <Suspense fallback={<div className={styles.chartLoading} role="status">Loading stock movement…</div>}>
              <StockMovementChart datasets={movement} />
            </Suspense>
            <InventoryHealthCard counts={counts} total={inventory.length} riskBuffer={riskBuffer} />
          </div>
        </>
      )}
      <PriorityWatchlist key={isInventory ? 'inventory' : 'dashboard'} items={inventory} prioritySkus={prioritySkus} counts={counts} onRestock={setRestockItems} fullInventory={isInventory} />
      {!isInventory && <RecentActivityCard feeds={feeds} drafts={drafts} />}
      {restockItems.length > 0 && <RestockDraft items={restockItems} onClose={closeDraft} onCreate={saveDraft} />}
    </div>
  );
}
