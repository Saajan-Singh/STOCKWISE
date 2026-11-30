import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import PriorityWatchlist from './components/dashboard/PriorityWatchlist.jsx';
import { PanelHeader, RequestError } from './components/dashboard/PanelControls.jsx';
import styles from './components/dashboard/dashboard.module.css';
import { createShipment, deleteItem, getItems, getSales } from './services/api.js';
import useApiData, { dataUpdatedEvent } from './services/useApiData.js';

function localDateKey(date = new Date()) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function loadInventory(signal) {
  const [items, sales] = await Promise.all([getItems({ signal }), getSales({ signal })]);
  const now = new Date();
  const today = localDateKey(now);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
  const windowStart = localDateKey(start);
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
    else if (stock === 0 || (safetyStock > 0 && stock <= safetyStock) || days <= 2) status = 'critical';
    else if (stock <= rop) status = 'reorder';

    return {
      itemId, name, sku, stock, status, leadTimeDays, reorderQty, unit: 'units',
      demand: status === 'noData' ? null : demand,
      rop: status === 'noData' ? null : Math.ceil(rop),
      days: status === 'noData' || !Number.isFinite(days) ? null : Math.round(days * 10) / 10,
      orderQty: reorderQty || (status === 'critical' || status === 'reorder' ? Math.ceil(rop) : 0),
    };
  });
}

function defaultDeliveryDate(leadTimeDays) {
  const date = new Date();
  date.setDate(date.getDate() + (leadTimeDays || 0));
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function ReorderForm({ item, placingOrder, error, onCancel, onSubmit }) {
  const formId = `reorder-${item.itemId}`;
  return (
    <form
      id={formId}
      className={styles.reorderForm}
      aria-labelledby={`${formId}-heading`}
      onSubmit={event => onSubmit(event, item.itemId)}
      noValidate
    >
      <h3 id={`${formId}-heading`}>Reorder {item.name} (SKU: {item.sku})</h3>
      <label>
        Quantity to Reorder
        <input name="quantity" type="number" min="1" step="any" defaultValue={item.reorderQty || 25} required disabled={placingOrder} />
      </label>
      <label>
        Expected Delivery Date
        <input name="expectedDate" type="date" defaultValue={defaultDeliveryDate(item.leadTimeDays)} required disabled={placingOrder} />
      </label>
      <div className={styles.reorderActions}>
        <button type="button" className={styles.rowAction} onClick={onCancel} disabled={placingOrder}>Cancel</button>
        <button type="submit" className={styles.darkButton} disabled={placingOrder}>
          {placingOrder ? 'Placing...' : 'Confirm Order'}
        </button>
      </div>
      {error && <p className={styles.reorderError} role="alert">{error}</p>}
    </form>
  );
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
  const navigate = useNavigate();
  const { pathname, search, hash, state } = useLocation();
  const orderDraft = state?.orderDraft;
  const [restockItems, setRestockItems] = useState(() => {
    if (!orderDraft) return [];
    const item = items.find(item => item.itemId === orderDraft.itemId);
    return item ? [{ ...item, orderQty: orderDraft.quantity }] : [];
  });
  const [drafts, setDrafts] = useState([]);
  const [itemToRemove, setItemToRemove] = useState(null);
  const [orderingItemId, setOrderingItemId] = useState(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [placedOrders, setPlacedOrders] = useState(() => new Map());
  const counts = {
    critical: items.filter(item => item.status === 'critical').length,
    reorder: items.filter(item => item.status === 'reorder').length,
  };

  useEffect(() => {
    if (orderDraft) navigate({ pathname, search, hash }, { replace: true });
  }, [orderDraft, navigate, pathname, search, hash]);

  useEffect(() => {
    if (!placedOrders.size) return;
    const nextExpiry = Math.min(...placedOrders.values());
    const timer = window.setTimeout(() => {
      const now = Date.now();
      setPlacedOrders(previous => new Map([...previous].filter(([, expiry]) => expiry > now)));
    }, Math.max(0, nextExpiry - Date.now()));
    return () => window.clearTimeout(timer);
  }, [placedOrders]);

  function toggleOrder(itemId) {
    setOrderError('');
    setOrderingItemId(current => current === itemId ? null : itemId);
  }

  async function submitOrder(event, itemId) {
    event.preventDefault();
    if (placingOrder) return;

    const form = new FormData(event.currentTarget);
    const quantity = Number(form.get('quantity'));
    const expectedDate = form.get('expectedDate');
    if (!Number.isFinite(quantity) || quantity < 1) {
      setOrderError('Enter a quantity of at least 1.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expectedDate)) {
      setOrderError('Enter a valid expected delivery date.');
      return;
    }

    setOrderError('');
    setPlacingOrder(true);
    try {
      await createShipment({ item: itemId, quantity, expectedDate });
    } catch (error) {
      setOrderError(error.message || 'Could not place the order. Try again.');
      return;
    } finally {
      setPlacingOrder(false);
    }

    const expiry = Date.now() + 2000;
    setPlacedOrders(previous => new Map(previous).set(itemId, expiry));
    setOrderingItemId(null);
    window.dispatchEvent(new CustomEvent(dataUpdatedEvent));
  }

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
      <PriorityWatchlist
        items={items}
        counts={counts}
        fullInventory
        renderRowActions={item => {
          const expanded = orderingItemId === item.itemId;
          return (
            <>
              <div className={styles.inventoryRowActions}>
                <button
                  type="button"
                  className={styles.rowAction}
                  aria-label={`Order ${item.name}`}
                  aria-expanded={expanded}
                  aria-controls={expanded ? `reorder-${item.itemId}` : undefined}
                  onClick={() => toggleOrder(item.itemId)}
                  disabled={placingOrder}
                >Order</button>
                <button
                  type="button"
                  className={styles.removeAction}
                  aria-label={`Remove ${item.name}`}
                  onClick={() => setItemToRemove(item)}
                  disabled={placingOrder && expanded}
                >Remove</button>
              </div>
              <p className={styles.orderPlaced} role="status">{placedOrders.has(item.itemId) ? 'Order placed ✓' : ''}</p>
            </>
          );
        }}
        renderRowDetails={item => orderingItemId === item.itemId && (
          <ReorderForm
            item={item}
            placingOrder={placingOrder}
            error={orderError}
            onCancel={() => toggleOrder(item.itemId)}
            onSubmit={submitOrder}
          />
        )}
      />
      {restockItems.length > 0 && (
        <RestockDraft
          items={restockItems}
          onClose={() => setRestockItems([])}
          onSave={items => setDrafts(previous => [...previous, items])}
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
