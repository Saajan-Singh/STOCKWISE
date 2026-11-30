import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import PriorityWatchlist from './components/dashboard/PriorityWatchlist.jsx';
import { PanelHeader, RequestError } from './components/dashboard/PanelControls.jsx';
import styles from './components/dashboard/dashboard.module.css';
import { getItems, getSales } from './services/api.js';
import useApiData, { dataUpdatedEvent } from './services/useApiData.js';

async function loadInventory(signal) {
  const [items, sales] = await Promise.all([getItems({ signal }), getSales({ signal })]);
  const today = new Date().toISOString().slice(0, 10);
  const windowStart = new Date(Date.parse(today) - 29 * 86_400_000).toISOString().slice(0, 10);
  const unitsByItem = new Map();
  for (const sale of sales) {
    const itemId = sale.item?._id ?? sale.item;
    if (!itemId || sale.date > today) continue;
    const units = sale.date >= windowStart ? sale.quantitySold : 0;
    unitsByItem.set(itemId, (unitsByItem.get(itemId) ?? 0) + units);
  }

  return items.map(({ _id: itemId, name, sku, currentStock: stock, safetyStock, leadTimeDays, reorderQty }) => {
    const demand = (unitsByItem.get(itemId) ?? 0) / 30;
    const rop = demand * leadTimeDays + safetyStock;
    const days = demand > 0 ? stock / demand : stock === 0 ? 0 : Infinity;
    let status = 'healthy';
    if ((!unitsByItem.has(itemId) && stock === 0) || (demand === 0 && rop === 0)) status = 'noData';
    else if (stock === 0 || days <= 2) status = 'critical';
    else if (stock <= rop) status = 'reorder';

    return {
      itemId, name, sku, stock, status, unit: 'units',
      demand: status === 'noData' ? null : demand,
      rop: status === 'noData' ? null : Math.ceil(rop),
      days: status === 'noData' || !Number.isFinite(days) ? null : Math.round(days * 10) / 10,
      orderQty: reorderQty || (status === 'critical' || status === 'reorder' ? Math.ceil(rop) : 0),
    };
  });
}

function RestockDraft({ items, onClose, onSave }) {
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
      <p>Save this draft to the inventory page for this visit.</p>
      <div className={styles.dialogActions}>
        <button type="button" onClick={() => dialog.current.close()}>Cancel</button>
        <button type="button" className={styles.darkButton} onClick={() => {
          onSave(items);
          dialog.current.close();
        }}>Save draft</button>
      </div>
    </dialog>
  );
}

function Inventory({ items, error, refresh }) {
  const navigate = useNavigate();
  const { pathname, search, hash, state } = useLocation();
  const orderDraft = state?.orderDraft;
  const [restockItems, setRestockItems] = useState(() => {
    if (!orderDraft) return [];
    const item = items.find(item => item.itemId === orderDraft.itemId);
    return item ? [{ ...item, orderQty: orderDraft.quantity }] : [];
  });
  const [drafts, setDrafts] = useState([]);
  const counts = {
    critical: items.filter(item => item.status === 'critical').length,
    reorder: items.filter(item => item.status === 'reorder').length,
  };

  useEffect(() => {
    if (orderDraft) navigate({ pathname, search, hash }, { replace: true });
  }, [orderDraft, navigate, pathname, search, hash]);

  return (
    <div className={styles.dashboard}>
      {error && <RequestError message="Could not refresh inventory." onRetry={refresh} />}
      {drafts.length > 0 && (
        <details className={styles.draftHistory} open>
          <summary>Restock drafts saved ({drafts.length})</summary>
          <ul aria-live="polite">
            {drafts.map((draft, index) => (
              <li key={index}>{draft.map(item => `${item.orderQty} ${item.unit} · ${item.sku}`).join(' / ')}</li>
            ))}
          </ul>
        </details>
      )}
      <PriorityWatchlist items={items} counts={counts} onRestock={setRestockItems} fullInventory />
      {restockItems.length > 0 && (
        <RestockDraft
          items={restockItems}
          onClose={() => setRestockItems([])}
          onSave={items => setDrafts(previous => [...previous, items])}
        />
      )}
    </div>
  );
}

export default function InventoryPage() {
  const { data: items, error, refresh } = useApiData(loadInventory);

  useEffect(() => {
    window.addEventListener(dataUpdatedEvent, refresh);
    return () => window.removeEventListener(dataUpdatedEvent, refresh);
  }, [refresh]);

  if (items) return <Inventory items={items} error={error} refresh={refresh} />;

  return (
    <div className={styles.dashboard}>
      {error && <RequestError message="Could not load inventory." onRetry={refresh} />}
      {!error && (
        <section className={styles.panel} aria-labelledby="inventory-heading">
          <PanelHeader id="inventory-heading" icon="visibility" title="Inventory" />
          <p className={styles.panelFooter} role="status">Loading inventory…</p>
        </section>
      )}
    </div>
  );
}
