import React, { useEffect, useMemo, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import headerStyles from '../components/PageHeader.module.css';
import { Icon, RequestError } from '../components/dashboard/PanelControls.jsx';
import dashboardStyles from '../components/dashboard/dashboard.module.css';
import { getItems, getSales, getShipments } from '../services/api.js';
import { localDateKey, shiftLocalDate } from '../services/localDate.js';
import useApiData, { dataUpdatedEvent } from '../services/useApiData.js';
import { buildReport, downloadReportCsv, profitMargin } from './reportData.js';
import styles from './Reports.module.css';

const presets = [
  { value: '7d', label: '7D', days: 7 },
  { value: '30d', label: '30D', days: 30 },
  { value: 'all', label: 'All time' },
  { value: 'custom', label: 'Custom' },
];
const fulfillmentStatuses = [
  { key: 'received', label: 'Received' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'not_received', label: 'Not Received' },
];
const numbers = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 });
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

async function loadReports(signal) {
  const [items, sales, shipments] = await Promise.all([
    getItems({ signal }),
    getSales({ signal }),
    getShipments({ signal }),
  ]);
  return { items, sales, shipments };
}

function presetRange(date, days) {
  return { from: shiftLocalDate(date, 1 - days), to: localDateKey(date) };
}

function PeriodSummary({ totals, salesCount }) {
  const cards = [
    { label: 'Period Revenue', value: rupees.format(totals.revenue) },
    { label: 'Period Net Profit', value: rupees.format(totals.profit), positive: totals.profit > 0 },
    { label: 'Profit Margin', value: `${profitMargin(totals.profit, totals.revenue).toFixed(1)}%` },
    { label: 'Units Moved', value: numbers.format(totals.units), detail: `${numbers.format(salesCount)} ${salesCount === 1 ? 'order' : 'orders'}` },
  ];

  return (
    <dl className={styles.kpis} aria-label="Period profit and loss">
      {cards.map(({ label, value, positive, detail }) => (
        <div className={styles.panel} key={label}>
          <dt>{label}</dt>
          <dd data-positive={positive}>{value}</dd>
          {detail && <dd className={styles.kpiDetail}>{detail}</dd>}
        </div>
      ))}
    </dl>
  );
}

function MetricRows({ rows }) {
  return (
    <dl className={styles.metrics}>
      {rows.map(({ label, value, status, detail }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd data-status={status}>
            <strong>{value}</strong>
            {detail && <small>{detail}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function InventoryValuation({ valuation }) {
  const rows = [
    { label: 'Total Stock Value', value: rupees.format(valuation.stockValue) },
    { label: 'Potential Profit in Stock', value: rupees.format(valuation.potentialProfit) },
    {
      label: 'Expiry Value at Risk',
      value: rupees.format(valuation.expiryValue),
      detail: `${numbers.format(valuation.expiryCount)} ${valuation.expiryCount === 1 ? 'item' : 'items'} within 30 days`,
    },
  ];

  return (
    <section className={styles.panel} aria-labelledby="inventory-valuation-title">
      <header className={styles.panelHeader}>
        <h2 id="inventory-valuation-title"><Icon name="inventory_2" /> Inventory Valuation</h2>
        <p>Live Warehouse Snapshot</p>
      </header>
      <MetricRows rows={rows} />
    </section>
  );
}

function FulfillmentAudit({ fulfillment }) {
  const { total, missedUnits } = fulfillment;
  const rows = [
    { label: 'Restock Orders Placed', value: numbers.format(total) },
    ...fulfillmentStatuses.map(({ key, label }) => {
      const count = fulfillment[key];
      const percent = total ? count / total * 100 : 0;
      return {
        label,
        status: key,
        value: key === 'in_transit' ? numbers.format(count) : `${numbers.format(count)} · ${percent.toFixed(1)}%`,
        detail: key === 'not_received' ? `${numbers.format(missedUnits)} units missed` : '',
      };
    }),
  ];

  return (
    <section className={styles.panel} aria-labelledby="fulfillment-title">
      <header className={styles.panelHeader}>
        <h2 id="fulfillment-title"><Icon name="local_shipping" /> Shipment Fulfillment Audit</h2>
      </header>
      <MetricRows rows={rows} />
      <div className={styles.splitBar} aria-hidden="true">
        {fulfillmentStatuses.filter(({ key }) => fulfillment[key] > 0).map(({ key }) => (
          <span key={key} data-status={key} style={{ flexGrow: fulfillment[key] }} />
        ))}
      </div>
    </section>
  );
}

function ReportTable({ id, title, active, columns, rows, emptyMessage }) {
  return (
    <section id={id} className={styles.tableSection} data-inactive={!active} aria-label={title}>
      <h3 className={styles.printHeading}>{title}</h3>
      <div className={styles.tableScroll}>
        <table className={styles.table} aria-label={title}>
          <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>
            {rows.length ? rows : <tr><td colSpan={columns.length} className={styles.empty}>{emptyMessage}</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SkuTables({ topPerformers, deadStock }) {
  const [tab, setTab] = useState('top-performers');
  const views = [
    { id: 'top-performers', title: 'Top Performers' },
    { id: 'dead-stock', title: 'Dead Stock / Slow Movers' },
  ];

  return (
    <section className={styles.panel} aria-labelledby="sku-report-title">
      <header className={styles.panelHeader}>
        <h2 id="sku-report-title"><Icon name="table_chart" /> SKU Profitability &amp; Dead Stock</h2>
        <div className={`${headerStyles.segmented} ${styles.tableTabs}`} role="group" aria-label="SKU report view">
          {views.map(({ id, title }) => (
            <button key={id} type="button" aria-pressed={tab === id} aria-controls={id} onClick={() => setTab(id)}>
              {title}
            </button>
          ))}
        </div>
      </header>
      <ReportTable
        {...views[0]}
        active={tab === views[0].id}
        columns={['SKU', 'Item Name', 'Units Sold', 'Revenue', 'Net Profit', 'Margin %']}
        emptyMessage="No sales recorded in this period."
        rows={topPerformers.map(row => (
          <tr key={row.key}>
            <th scope="row">{row.sku || '—'}</th>
            <td>{row.name}</td>
            <td>{numbers.format(row.units)}</td>
            <td>{rupees.format(row.revenue)}</td>
            <td data-positive={row.profit > 0}>{rupees.format(row.profit)}</td>
            <td>{profitMargin(row.profit, row.revenue).toFixed(1)}%</td>
          </tr>
        ))}
      />
      <ReportTable
        {...views[1]}
        active={tab === views[1].id}
        columns={['SKU', 'Item Name', 'Current Stock', 'Tied-Up Capital (₹)', 'Expiry Date']}
        emptyMessage="No inventory items without sales in this period."
        rows={deadStock.map(item => (
          <tr key={item.id}>
            <th scope="row">{item.sku}</th>
            <td>{item.name}</td>
            <td>{numbers.format(item.stock)}</td>
            <td>{rupees.format(item.stockValue)}</td>
            <td>{item.expiryDate ? <time dateTime={item.expiryDate}>{item.expiryDate}</time> : '—'}</td>
          </tr>
        ))}
      />
    </section>
  );
}

function ExportCenter({ report, hasPeriod }) {
  const amount = value => Number(value.toFixed(2));
  const exports = [
    {
      label: 'Export Sales Ledger (.CSV)',
      name: 'sales-ledger',
      disabled: !hasPeriod,
      headers: ['Sale date', 'SKU', 'Item name', 'Units sold', 'Unit price (INR)', 'Unit profit (INR)', 'Revenue (INR)', 'Net profit (INR)'],
      rows: () => report.ledger.map(sale => [
        sale.date, sale.sku, sale.name, sale.units, amount(sale.unitPrice), amount(sale.unitProfit), amount(sale.revenue), amount(sale.profit),
      ]),
    },
    {
      label: 'Export Inventory Valuation (.CSV)',
      name: 'inventory-valuation',
      headers: ['SKU', 'Item name', 'Current stock', 'Unit price (INR)', 'Unit profit (INR)', 'Stock value (INR)', 'Potential profit (INR)', 'Expiry date', 'Expiry value at risk (INR)'],
      rows: () => report.inventory.map(item => [
        item.sku, item.name, item.stock, amount(item.unitPrice), amount(item.unitProfit), amount(item.stockValue),
        amount(item.potentialProfit), item.expiryDate, item.expiring ? amount(item.stockValue) : 0,
      ]),
    },
    {
      label: 'Export Shipment Log (.CSV)',
      name: 'shipment-log',
      headers: ['Shipment code', 'Date placed', 'Expected date', 'Received date', 'SKU', 'Item name', 'Quantity', 'Supplier', 'Status'],
      rows: () => report.shipmentLog.map(shipment => [
        shipment.shipmentCode, shipment.placedDate, shipment.expectedDate, shipment.receivedDate, shipment.sku,
        shipment.name, shipment.quantity, shipment.supplierName, shipment.status,
      ]),
    },
  ];

  return (
    <section className={`${styles.panel} ${styles.exportCenter}`} aria-labelledby="export-title">
      <header className={styles.panelHeader}>
        <h2 id="export-title"><Icon name="file_download" /> Export Center (CSV)</h2>
      </header>
      <div className={styles.exportButtons}>
        {exports.map(({ label, name, disabled, headers, rows }) => (
          <button key={name} className={headerStyles.button} type="button" disabled={disabled} onClick={() => downloadReportCsv(name, headers, rows())}>
            <Icon name="download" /> {label}
          </button>
        ))}
      </div>
    </section>
  );
}

export default function Reports() {
  const { data, error, refresh } = useApiData(loadReports);
  const [preset, setPreset] = useState('30d');
  const [customRange, setCustomRange] = useState(() => presetRange(new Date(), 30));
  const today = localDateKey(new Date());
  const range = useMemo(() => {
    if (preset === 'all') return {};
    if (preset === 'custom') {
      const { from, to } = customRange;
      return from && to && from <= to ? customRange : null;
    }
    const { days } = presets.find(option => option.value === preset);
    return presetRange(new Date(`${today}T12:00:00`), days);
  }, [preset, customRange, today]);
  const report = useMemo(() => data && buildReport(data, range, new Date(`${today}T12:00:00`)), [data, range, today]);

  useEffect(() => {
    window.addEventListener(dataUpdatedEvent, refresh);
    return () => window.removeEventListener(dataUpdatedEvent, refresh);
  }, [refresh]);

  const rangeError = preset === 'custom' && !range
    ? 'Choose both dates and make sure From is on or before To.'
    : '';

  return (
    <div className={`${dashboardStyles.dashboard} ${styles.reports}`}>
      <PageHeader
        id="reports-heading"
        icon="analytics"
        title="Reports"
        subtitle={range && (range.from ? `${range.from} – ${range.to}` : 'All time')}
        printable
        feedback={rangeError && <p className={styles.rangeError} id="report-range-error" role="alert">{rangeError}</p>}
      >
        <div className={headerStyles.segmented} role="group" aria-label="Report date range">
          {presets.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={preset === value} onClick={() => setPreset(value)}>{label}</button>
          ))}
        </div>
        {preset === 'custom' && (
          <div className={styles.dateFields}>
            {['from', 'to'].map(bound => (
              <label key={bound}>
                {bound}
                <input
                  type="date"
                  value={customRange[bound]}
                  aria-invalid={rangeError ? true : undefined}
                  aria-describedby={rangeError ? 'report-range-error' : undefined}
                  onChange={event => setCustomRange({ ...customRange, [bound]: event.target.value })}
                />
              </label>
            ))}
          </div>
        )}
        <button className={`${headerStyles.button} ${headerStyles.primaryButton}`} type="button" disabled={!report || !range} onClick={() => window.print()}>
          <Icon name="print" /> Print / PDF
        </button>
      </PageHeader>
      {error && (
        <div className={styles.status}>
          <RequestError message={report ? 'Could not refresh reports.' : 'Could not load reports.'} onRetry={refresh} />
        </div>
      )}
      {!report && !error && <p className={styles.loading} role="status">Loading reports…</p>}
      {report && (
        <>
          {range && <PeriodSummary totals={report.totals} salesCount={report.ledger.length} />}
          <div className={styles.detailGrid}>
            <InventoryValuation valuation={report.valuation} />
            {range && <FulfillmentAudit fulfillment={report.fulfillment} />}
          </div>
          {range && <SkuTables topPerformers={report.topPerformers} deadStock={report.deadStock} />}
          <ExportCenter report={report} hasPeriod={Boolean(range)} />
        </>
      )}
    </div>
  );
}
