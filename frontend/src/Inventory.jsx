import React, { useEffect, useRef, useState } from 'react';
import OrderDialog from './components/OrderDialog.jsx';
import PriorityWatchlist from './components/dashboard/PriorityWatchlist.jsx';
import { PanelHeader, RequestError } from './components/dashboard/PanelControls.jsx';
import styles from './components/dashboard/dashboard.module.css';
import { deleteItem, getItems, getSales } from './services/api.js';
import { localDateKey, shiftLocalDate } from './services/localDate.js';
import useApiData, { dataUpdatedEvent } from './services/useApiData.js';

async function loadInventory(signal) {
  const [items, sales] = await Promise.all([getItems({ signal }), getSales({ signal })]);
  const now = new Date();
  const today = localDateKey(now);
  const windowStart = shiftLocalDate(now, -29);
  const unitsByItem = new Map();
  for (const sale of sales) {
    const itemId = sale.item?._id ?? sale.item;
    if (!itemId || sale.date > today) continue;
    const units = sale.date >= windowStart ? sale.quantitySold : 0;
    unitsByItem.set(itemId, (unitsByItem.get(itemId) ?? 0) + units);
  }

  return items.map(({ _id: itemId, name, sku, currentStock: stock, safetyStock, leadTimeDays, reorderQty, supplier }) => {
    const demand = (unitsByItem.get(itemId) ?? 0) / 30;
    const rop = demand * leadTimeDays + safetyStock;
    const days = demand > 0 ? stock / demand : stock === 0 ? 0 : Infinity;
    let status = 'healthy';
    if ((!unitsByItem.has(itemId) && stock === 0) || (demand === 0 && rop === 0)) status = 'noData';
    else if (stock === 0 || (safetyStock > 0 && stock <= safetyStock) || days <= 2) status = 'critical';
    else if (stock <= rop) status = 'reorder';

    return {
      itemId, name, sku, stock, status, leadTimeDays, reorderQty, supplier, unit: 'units',
      demand: status === 'noData' ? null : demand,
      rop: status === 'noData' ? null : Math.ceil(rop),
      days: status === 'noData' || !Number.isFinite(days) ? null : Math.round(days * 10) / 10,
      orderQty: reorderQty || (status === 'critical' || status === 'reorder' ? Math.ceil(rop) : 0),
    };
  });
}

function RemoveItemDialog({ item, onClose, onRemoved }) {
  const dialog = useRef(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  async function confirmRemoval() {
    setSubmitting(true);
    setError('');
    try {
      await deleteItem(item.itemId);
    } catch (error) {
      setError(error.message || 'Could not remove the item. Try again.');
      setSubmitting(false);
      return;
    }
    dialog.current?.close();
    onRemoved(item.itemId);
  }

  return (
    <dialog
      ref={dialog}
      className={`${styles.restockDialog} ${styles.removeDialog}`}
      aria-labelledby="remove-item-heading"
      aria-describedby="remove-item-details"
      onCancel={event => { if (submitting) event.preventDefault(); }}
      onClose={onClose}
    >
      <h2 id="remove-item-heading">Remove item from stock</h2>
      <div id="remove-item-details">
        <p className={styles.removeItemIdentity}><strong>{item.name}</strong> <span>{item.sku}</span></p>
        <p>This will also remove the item's associated sales and shipments.</p>
      </div>
      {error && <p className={styles.removeError} role="alert">{error}</p>}
      <div className={styles.dialogActions}>
        <button type="button" disabled={submitting} onClick={() => dialog.current.close()}>Cancel</button>
        <button type="button" className={styles.confirmRemove} disabled={submitting} onClick={confirmRemoval}>
          {submitting ? 'Removing...' : 'Confirm remove'}
        </button>
      </div>
    </dialog>
  );
}

function Inventory({ items, error, refresh, onRemoved }) {
  const [itemToRemove, setItemToRemove] = useState(null);
  const [orderingItem, setOrderingItem] = useState(null);
  const [placedOrders, setPlacedOrders] = useState(() => new Map());
  const counts = {
    critical: items.filter(item => item.status === 'critical').length,
    reorder: items.filter(item => item.status === 'reorder').length,
  };

  useEffect(() => {
    if (!placedOrders.size) return;
    const nextExpiry = Math.min(...placedOrders.values());
    const timer = window.setTimeout(() => {
      const now = Date.now();
      setPlacedOrders(previous => new Map([...previous].filter(([, expiry]) => expiry > now)));
    }, Math.max(0, nextExpiry - Date.now()));
    return () => window.clearTimeout(timer);
  }, [placedOrders]);

  function markOrderPlaced(itemId) {
    const expiry = Date.now() + 2000;
    setPlacedOrders(previous => new Map(previous).set(itemId, expiry));
  }

  return (
    <div className={styles.dashboard}>
      {error && <RequestError message="Could not refresh inventory." onRetry={refresh} />}
      <PriorityWatchlist
        items={items}
        counts={counts}
        fullInventory
        renderRowActions={item => (
          <>
            <div className={styles.inventoryRowActions}>
              <button
                type="button"
                className={styles.rowAction}
                aria-label={`Order ${item.name}`}
                aria-haspopup="dialog"
                onClick={() => setOrderingItem(item)}
              >Order</button>
              <button
                type="button"
                className={styles.removeAction}
                aria-label={`Remove ${item.name}`}
                onClick={() => setItemToRemove(item)}
              >Remove</button>
            </div>
            <p className={styles.orderPlaced} role="status">{placedOrders.has(item.itemId) ? 'Order placed ✓' : ''}</p>
          </>
        )}
      />
      {orderingItem && (
        <OrderDialog
          item={orderingItem}
          quantity={orderingItem.reorderQty}
          onClose={() => setOrderingItem(null)}
          onPlaced={() => markOrderPlaced(orderingItem.itemId)}
        />
      )}
      {itemToRemove && (
        <RemoveItemDialog item={itemToRemove} onClose={() => setItemToRemove(null)} onRemoved={onRemoved} />
      )}
    </div>
  );
}

export default function InventoryPage() {
  const { data: items, error, refresh } = useApiData(loadInventory);
  const [removedIds, setRemovedIds] = useState(() => new Set());

  useEffect(() => {
    window.addEventListener(dataUpdatedEvent, refresh);
    return () => window.removeEventListener(dataUpdatedEvent, refresh);
  }, [refresh]);

  function handleRemoved(itemId) {
    setRemovedIds(previous => new Set(previous).add(itemId));
    window.dispatchEvent(new CustomEvent(dataUpdatedEvent, { detail: { deletedItemId: itemId } }));
  }

  if (items) {
    return <Inventory items={items.filter(item => !removedIds.has(item.itemId))} error={error} refresh={refresh} onRemoved={handleRemoved} />;
  }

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
