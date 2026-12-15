import React, { useCallback, useEffect, useRef, useState } from 'react';
import OrderDialog from './components/OrderDialog.jsx';
import PageHeader, { PageSearch } from './components/PageHeader.jsx';
import headerStyles from './components/PageHeader.module.css';
import PriorityWatchlist from './components/dashboard/PriorityWatchlist.jsx';
import { RequestError, SegmentedControl } from './components/dashboard/PanelControls.jsx';
import styles from './components/dashboard/dashboard.module.css';
import { deleteItem, getItems, getSales } from './services/api.js';
import { nonnegativeAmount } from './services/inventoryNumbers.js';
import { shiftLocalDate } from './services/localDate.js';
import useApiData from './services/useApiData.js';
import useLocalToday from './services/useLocalToday.js';

const stockFilters = [
  { value: 'all', text: 'All' },
  { value: 'critical', text: 'Critical' },
  { value: 'reorder', text: 'Reorder' },
];
const numbers = new Intl.NumberFormat('en-IN');

async function loadInventory(signal, today) {
  const [items, sales] = await Promise.all([getItems({ signal }), getSales({ signal })]);
  const windowStart = shiftLocalDate(new Date(`${today}T12:00:00`), -29);
  const unitsByItem = new Map();
  for (const sale of sales) {
    const itemId = sale.item?._id ?? sale.item;
    if (!itemId || sale.date > today) continue;
    const units = sale.date >= windowStart ? nonnegativeAmount(sale.quantitySold) : 0;
    unitsByItem.set(itemId, (unitsByItem.get(itemId) ?? 0) + units);
  }

  return items.map(({ _id: itemId, name, sku, currentStock, safetyStock: storedSafetyStock, leadTimeDays: storedLeadTime, reorderQty, supplier }) => {
    const stock = nonnegativeAmount(currentStock);
    const safetyStock = nonnegativeAmount(storedSafetyStock);
    const leadTimeDays = nonnegativeAmount(storedLeadTime);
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
  const locked = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  async function confirmRemoval() {
    if (locked.current) return;
    locked.current = true;
    setSubmitting(true);
    setError('');
    try {
      await deleteItem(item.itemId);
    } catch (error) {
      setError(error.message || 'Could not remove the item. Try again.');
      locked.current = false;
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
      onCancel={event => { if (locked.current) event.preventDefault(); }}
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
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [itemToRemove, setItemToRemove] = useState(null);
  const [orderingItem, setOrderingItem] = useState(null);
  const [placedOrders, setPlacedOrders] = useState(() => new Map());
  const criticalCount = items?.filter(item => item.status === 'critical').length;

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
    <div className={`${styles.dashboard} ${styles.page}`}>
      <PageHeader
        id="inventory-heading"
        icon="inventory_2"
        title="Inventory"
        subtitle={items && `${numbers.format(items.length)} SKUs tracked • ${numbers.format(criticalCount)} critical`}
      >
        <PageSearch label="Filter inventory by item name or SKU" placeholder="Filter SKU / Item..." value={search} onChange={setSearch} />
        <SegmentedControl label="Filter by stock status" options={stockFilters} selected={filter} onChange={setFilter} className={headerStyles.segmented} />
      </PageHeader>
      {error && <RequestError message={items ? 'Could not refresh inventory.' : 'Could not load inventory.'} onRetry={refresh} />}
      {items ? (
        <PriorityWatchlist
          items={items}
          search={search}
          filter={filter}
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
      ) : !error && (
        <section className={styles.panel} aria-labelledby="inventory-heading">
          <p className={styles.panelFooter} role="status">Loading inventory…</p>
        </section>
      )}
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
  const today = useLocalToday();
  const load = useCallback(signal => loadInventory(signal, today), [today]);
  const { data: items, error, refresh } = useApiData(load);
  const [removedIds, setRemovedIds] = useState(() => new Set());

  function handleRemoved(itemId) {
    setRemovedIds(previous => new Set(previous).add(itemId));
  }

  return <Inventory items={items?.filter(item => !removedIds.has(item.itemId))} error={error} refresh={refresh} onRemoved={handleRemoved} />;
}
