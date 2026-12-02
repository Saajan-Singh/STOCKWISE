import React, { useEffect, useState } from 'react';
import PageHeader, { PageSearch } from '../components/PageHeader.jsx';
import { RequestError } from '../components/dashboard/PanelControls.jsx';
import styles from '../components/dashboard/dashboard.module.css';
import { getItems, getSales } from '../services/api.js';
import useApiData, { dataUpdatedEvent } from '../services/useApiData.js';

const columns = ['Date', 'Time', 'Item Name', 'SKU', 'Qty Sold', 'Revenue', 'Profit'];
const numbers = new Intl.NumberFormat('en-IN');

async function loadSales(signal) {
  const sales = await getSales({ signal });
  const needsItemPrices = sales.some(({ item, unitPriceAtSale, unitProfitAtSale }) => item?._id && (
    (unitPriceAtSale == null && item.unitPrice == null)
    || (unitProfitAtSale == null && item.unitProfit == null)
  ));
  const items = needsItemPrices ? await getItems({ signal }) : [];
  const itemsById = new Map(items.map(item => [item._id, item]));
  const records = sales.map(({ _id, date, createdAt, item, quantitySold, unitPriceAtSale, unitProfitAtSale }) => {
    const currentItem = itemsById.get(item?._id);
    const unitPrice = unitPriceAtSale ?? item?.unitPrice ?? currentItem?.unitPrice ?? 0;
    const unitProfit = unitProfitAtSale ?? item?.unitProfit ?? currentItem?.unitProfit ?? 0;
    const timestamp = createdAt ? new Date(createdAt) : null;
    const time = timestamp && Number.isFinite(timestamp.getTime())
      ? timestamp.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase()
      : null;

    return {
      id: _id,
      date,
      createdAt,
      time,
      name: item?.name || 'Removed Item',
      sku: item?.sku || '—',
      quantitySold,
      revenue: quantitySold * unitPrice,
      profit: quantitySold * unitProfit,
    };
  });

  return {
    records,
    totalUnits: records.reduce((sum, record) => sum + record.quantitySold, 0),
    totalRevenue: records.reduce((sum, record) => sum + record.revenue, 0),
  };
}

export default function Sales() {
  const { data, error, refresh } = useApiData(loadSales);
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const rows = data?.records.filter(({ name, sku }) =>
    name.toLowerCase().includes(query) || sku.toLowerCase().includes(query));
  const summary = data && `Records ${numbers.format(data.records.length)} • Units sold ${numbers.format(data.totalUnits)} • Revenue ₹${numbers.format(data.totalRevenue)}`;

  useEffect(() => {
    window.addEventListener(dataUpdatedEvent, refresh);
    return () => window.removeEventListener(dataUpdatedEvent, refresh);
  }, [refresh]);

  return (
    <div className={`${styles.dashboard} ${styles.page}`}>
      <PageHeader id="sales-heading" icon="receipt_long" title="Sales" subtitle={summary}>
        <PageSearch label="Filter sales by item name or SKU" placeholder="Filter SKU / Item..." value={search} onChange={setSearch} />
      </PageHeader>
      {error && <RequestError message={data ? 'Could not refresh sales.' : 'Could not load sales.'} onRetry={refresh} />}
      <section className={styles.panel} aria-labelledby="sales-heading">
        {rows ? (
          <div className={styles.tableScroll}>
            <table className={`${styles.watchlist} ${styles.salesTable}`} aria-labelledby="sales-heading">
              <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
              <tbody>
                {rows.map(sale => (
                  <tr key={sale.id}>
                    <td><time dateTime={sale.date}>{sale.date}</time></td>
                    <td>{sale.time ? <time dateTime={sale.createdAt}>{sale.time}</time> : '—'}</td>
                    <th scope="row">{sale.name}</th>
                    <td>{sale.sku}</td>
                    <td className={`${styles.salesMetric} ${styles.stockCell}`}>{numbers.format(sale.quantitySold)} units</td>
                    <td className={styles.salesMetric}>₹{numbers.format(sale.revenue)}</td>
                    <td className={styles.salesMetric} data-positive={sale.profit > 0}>₹{numbers.format(sale.profit)}</td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td className={styles.noRows} colSpan={columns.length}>
                      {data.records.length ? 'No sales match your search.' : 'No sales recorded yet. Use LOG SALE in the top bar to record a sale.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : !error && <p className={styles.panelFooter} role="status">Loading sales…</p>}
      </section>
    </div>
  );
}
