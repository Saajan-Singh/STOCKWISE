export function localDateKey(date) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftLocalDate(date, days) {
  const shifted = new Date(date);
  shifted.setDate(shifted.getDate() + days);
  return localDateKey(shifted);
}

function timestampDateKey(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  return Number.isFinite(date.getTime()) ? localDateKey(date) : '';
}

export function profitMargin(profit, revenue) {
  return revenue ? profit / revenue * 100 : 0;
}

export function buildReport({ items, sales, shipments }, range, now) {
  const today = localDateKey(now);
  const expiryLimit = shiftLocalDate(now, 30);
  const itemsById = new Map(items.map(item => [item._id, item]));
  const inRange = date => range && (!range.from || (date && date >= range.from && date <= range.to));
  const salesBySku = new Map();
  const soldItemIds = new Set();
  const soldSkus = new Set();
  const totals = { revenue: 0, profit: 0, units: 0 };
  const ledger = [];

  for (const sale of sales) {
    if (!inRange(sale.date)) continue;
    const itemId = sale.item?._id ?? sale.item;
    const item = itemsById.get(itemId);
    const sku = sale.item?.sku ?? item?.sku ?? '';
    const name = sale.item?.name ?? item?.name ?? 'Removed item';
    const unitPrice = sale.unitPriceAtSale ?? sale.item?.unitPrice ?? item?.unitPrice ?? 0;
    const unitProfit = sale.unitProfitAtSale ?? sale.item?.unitProfit ?? item?.unitProfit ?? 0;
    const units = sale.quantitySold;
    const revenue = units * unitPrice;
    const profit = units * unitProfit;
    ledger.push({ date: sale.date, sku, name, units, unitPrice, unitProfit, revenue, profit });

    if (itemId) soldItemIds.add(itemId);
    if (sku) soldSkus.add(sku);
    const key = sku || itemId || sale._id;
    const row = salesBySku.get(key) ?? { key, sku, name, units: 0, revenue: 0, profit: 0 };
    row.units += units;
    row.revenue += revenue;
    row.profit += profit;
    salesBySku.set(key, row);
    totals.units += units;
    totals.revenue += revenue;
    totals.profit += profit;
  }

  const valuation = { stockValue: 0, potentialProfit: 0, expiryValue: 0, expiryCount: 0 };
  const inventory = items.map(item => {
    const { _id, sku, name, currentStock: stock } = item;
    const unitPrice = item.unitPrice ?? 0;
    const unitProfit = item.unitProfit ?? 0;
    // MongoDB serializes expiry dates at midnight UTC. Preserve the entered calendar date.
    const expiryDate = item.expiryDate?.slice(0, 10) ?? '';
    const stockValue = stock * unitPrice;
    const potentialProfit = stock * unitProfit;
    const expiring = expiryDate >= today && expiryDate <= expiryLimit;
    valuation.stockValue += stockValue;
    valuation.potentialProfit += potentialProfit;
    if (expiring) {
      valuation.expiryValue += stockValue;
      valuation.expiryCount += 1;
    }
    return { id: _id, sku, name, stock, unitPrice, unitProfit, stockValue, potentialProfit, expiryDate, expiring };
  });

  const fulfillment = { total: 0, received: 0, in_transit: 0, not_received: 0, missedUnits: 0 };
  const shipmentLog = shipments.map(shipment => {
    const { shipmentCode, item, quantity, supplierName, expectedDate, status } = shipment;
    const placedDate = timestampDateKey(shipment.createdAt);
    if (inRange(placedDate)) {
      fulfillment.total += 1;
      fulfillment[status] += 1;
      if (status === 'not_received') fulfillment.missedUnits += quantity;
    }
    return {
      shipmentCode, placedDate, expectedDate, status, supplierName, quantity,
      sku: item?.sku ?? '',
      name: item?.name ?? 'Removed item',
      receivedDate: timestampDateKey(shipment.receivedAt),
    };
  });

  const topPerformers = [...salesBySku.values()].sort((a, b) => b.profit - a.profit || a.sku.localeCompare(b.sku));
  const deadStock = inventory.filter(item => !soldItemIds.has(item.id) && !soldSkus.has(item.sku))
    .sort((a, b) => b.stockValue - a.stockValue || a.sku.localeCompare(b.sku));

  return { totals, ledger, valuation, inventory, fulfillment, shipmentLog, topPerformers, deadStock };
}

function csvField(value) {
  if (typeof value === 'number') return String(value);
  const text = String(value ?? '');
  // Keep SKU and supplier text from being interpreted as spreadsheet formulas.
  const safeText = /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/u.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

export function downloadReportCsv(name, headers, rows) {
  const csv = [headers, ...rows].map(row => row.map(csvField).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv, '\r\n'], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `stockwise-${name}-${localDateKey(new Date())}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
