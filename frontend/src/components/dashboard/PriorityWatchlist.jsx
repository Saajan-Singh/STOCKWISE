import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon, PanelHeader, SegmentedControl } from './PanelControls.jsx';
import styles from './dashboard.module.css';

const statusNames = { critical: 'Critical', reorder: 'Reorder', healthy: 'Healthy', noData: 'No Data' };
const columns = ['Item Name', 'Stock', 'Avg Demand', 'ROP', 'Days Left', 'Status', 'Action'];
const inventoryColumns = [columns[0], 'SKU', ...columns.slice(1, -1), 'Actions'];
const statusOrder = ['critical', 'reorder', 'healthy', 'noData'];

export default function PriorityWatchlist({ items, prioritySkus, counts, onRestock, onRemove, fullInventory = false }) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const defaultView = !fullInventory && !query && filter === 'all';
  const rows = useMemo(() => {
    if (defaultView) {
      return prioritySkus.map(sku => items.find(item => item.sku === sku)).filter(Boolean);
    }
    return items
      .filter(item => (filter === 'all' || item.status === filter)
        && (item.name.toLowerCase().includes(query) || item.sku.toLowerCase().includes(query)))
      .sort((a, b) => statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status)
        || (a.days ?? Infinity) - (b.days ?? Infinity));
  }, [items, prioritySkus, defaultView, filter, query]);
  const options = [
    { value: 'all', text: 'All' },
    { value: 'critical', text: `Critical (${counts.critical})`, tone: 'critical' },
    { value: 'reorder', text: `Reorder (${counts.reorder})`, tone: 'reorder' },
  ];

  return (
    <section className={styles.panel} aria-labelledby="watchlist-heading">
      <PanelHeader id="watchlist-heading" icon="visibility" title={fullInventory ? 'Inventory' : 'Priority watchlist'}>
        <div className={styles.watchlistTools}>
          <label className={styles.searchField}>
            <input type="search" aria-label="Filter SKU or item" placeholder="Filter SKU / Item..." value={search} onChange={event => setSearch(event.target.value)} />
            <Icon name="search" />
          </label>
          {fullInventory && <SegmentedControl label="Filter by stock status" options={options} selected={filter} onChange={setFilter} />}
          <Link className={styles.inlineLink} to={fullInventory ? '/dashboard/' : '/inventory'}>{fullInventory ? 'Dashboard' : 'View all'} <span aria-hidden="true">{fullInventory ? '↗' : '→'}</span></Link>
        </div>
      </PanelHeader>
      <div className={styles.tableScroll}>
        <table className={styles.watchlist}>
          <thead><tr>{(fullInventory ? inventoryColumns : columns).map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead>
          <tbody>
            {rows.map(item => (
              <tr key={item.sku} data-tone={item.status}>
                <th scope="row">
                  {item.name}
                  {!fullInventory && <small className={styles.itemSku}>{item.sku}</small>}
                </th>
                {fullInventory && <td>{item.sku}</td>}
                <td className={styles.stockCell}>{item.stock} {item.unit}</td>
                <td>{item.demand === null ? '—' : `${item.demand.toFixed(1)} / day`}</td>
                <td>{item.rop === null ? '—' : `${item.rop} ${item.unit}`}</td>
                <td>{item.days === null ? '—' : <span className={styles.daysPill} data-tone={item.status}>~{item.days} days</span>}</td>
                <td><span className={styles.statusBadge} data-tone={item.status}>{statusNames[item.status]}</span></td>
                <td>
                  <div className={styles.inventoryRowActions}>
                    {item.orderQty ? <button type="button" className={styles.rowAction} aria-label={`${item.status === 'critical' ? 'Restock' : 'Order'} ${item.name}`} onClick={() => onRestock([item])}>{item.status === 'critical' ? 'Restock' : 'Order'}</button> : !onRemove && '—'}
                    {onRemove && <button type="button" className={styles.removeAction} aria-label={`Remove ${item.name}`} onClick={() => onRemove(item)}>Remove</button>}
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td className={styles.noRows} colSpan={fullInventory ? inventoryColumns.length : columns.length}>No items match your filters.</td></tr>}
          </tbody>
        </table>
      </div>
      <footer className={styles.panelFooter}>
        <span aria-live="polite">Showing {rows.length}{defaultView ? ' priority' : ''} {rows.length === 1 ? 'item' : 'items'} out of {items.length} active SKUs</span>
      </footer>
    </section>
  );
}
