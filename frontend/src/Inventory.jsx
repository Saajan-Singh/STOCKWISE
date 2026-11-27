import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import PriorityWatchlist from './components/dashboard/PriorityWatchlist.jsx';
import styles from './components/dashboard/dashboard.module.css';
import { mockDashboardData } from './data/mockDashboardData.js';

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

export default function Inventory({ items = mockDashboardData.inventory }) {
  const navigate = useNavigate();
  const { pathname, search, hash, state } = useLocation();
  const orderDraft = state?.orderDraft;
  const [restockItems, setRestockItems] = useState(() => {
    if (!orderDraft) return [];
    const item = items.find(item => item.sku === orderDraft.sku);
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
