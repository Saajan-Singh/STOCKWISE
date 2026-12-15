const Item = require('../models/Item');
const Sale = require('../models/Sale');
const Shipment = require('../models/Shipment');
const { calendarKey, calendarKeyInZone, parseDateKey, resolveTimeZone } = require('../utils/calendarDate');

const rangeDays = new Map([['7d', 7], ['30d', 30]]);
const orderPriority = { critical: 0, reorder: 1 };
const demandDays = 30;
const msPerDay = 86_400_000;
const dayLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function addDays(date, days) {
  return new Date(date.getTime() + days * msPerDay);
}

function safeAmount(value) {
  return Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER ? value : 0;
}

function aggregateAmount(field) {
  return { $cond: [
    { $and: [{ $isNumber: field }, { $gte: [field, 0] }, { $lte: [field, Number.MAX_SAFE_INTEGER] }] },
    field,
    0
  ] };
}

function percentChange(current, previous) {
  if (!previous) return null;
  const change = (current - previous) / Math.abs(previous) * 100;
  return Number.isFinite(change) ? change : null;
}

function roundPercent(value) {
  return value === null ? null : Number(value.toFixed(1));
}

function classifyItem(item, soldUnits, hasSalesHistory) {
  const avgDailyDemand = soldUnits / demandDays;
  const currentStock = safeAmount(item.currentStock);
  const leadTimeDays = safeAmount(item.leadTimeDays);
  const safetyStock = safeAmount(item.safetyStock);
  const rop = avgDailyDemand * leadTimeDays + safetyStock;
  const daysLeft = avgDailyDemand > 0 ? currentStock / avgDailyDemand : currentStock === 0 ? 0 : Infinity;

  if ((!hasSalesHistory && currentStock === 0) || (avgDailyDemand === 0 && rop === 0)) {
    return { status: 'noData', daysLeft, rop };
  }
  if (currentStock === 0 || (safetyStock > 0 && currentStock <= safetyStock) || daysLeft <= 2) return { status: 'critical', daysLeft, rop };
  if (currentStock <= rop) return { status: 'reorder', daysLeft, rop };
  return { status: 'healthy', daysLeft, rop };
}

exports.getSummary = async (req, res, next) => {
  const { range = '7d' } = req.query;
  const days = rangeDays.get(range);
  if (!days) return res.status(400).json({ message: 'Range must be 7d or 30d' });

  const user = req.user._id;
  const timeZone = resolveTimeZone(req.query.timeZone);
  const today = parseDateKey(req.query.today) ?? parseDateKey(calendarKeyInZone(new Date(), timeZone));
  const todayKey = calendarKey(today);
  const yesterdayKey = calendarKey(addDays(today, -1));
  const movementStart = addDays(today, 1 - days);
  const saleUnits = aggregateAmount('$quantitySold');

  try {
    const [items, sales, recentSales, itemsWithSales, restocks, nextShipment, inTransitCount] = await Promise.all([
      Item.find({ user }).select('name sku currentStock leadTimeDays safetyStock reorderQty unitPrice unitProfit expiryDate supplier').lean(),
      Sale.aggregate([
        { $match: { user, date: { $gte: calendarKey(addDays(today, 1 - demandDays)), $lte: todayKey } } },
        { $group: {
          _id: { item: '$item', date: '$date' },
          units: { $sum: saleUnits },
          snapshottedRevenue: { $sum: { $multiply: [saleUnits, aggregateAmount('$unitPriceAtSale')] } },
          legacyUnits: { $sum: { $cond: [{ $eq: [{ $ifNull: ['$unitPriceAtSale', null] }, null] }, saleUnits, 0] } }
        } }
      ]),
      Sale.find({ user, date: { $in: [yesterdayKey, todayKey] } })
        .select('item date quantitySold unitProfitAtSale')
        .lean(),
      Sale.distinct('item', { user, date: { $lte: todayKey } }),
      Shipment.aggregate([
        { $match: { user, status: 'received', receivedAt: { $type: 'date' } } },
        { $project: {
          quantity: 1,
          movementDate: { $dateToString: {
            format: '%Y-%m-%d',
            date: '$receivedAt',
            timezone: timeZone
          } }
        } },
        { $match: { movementDate: { $gte: calendarKey(movementStart), $lte: todayKey } } },
        { $group: { _id: '$movementDate', units: { $sum: aggregateAmount('$quantity') } } }
      ]),
      Shipment.findOne({ user, status: 'in_transit' })
        .sort({ expectedDate: 1, createdAt: 1, _id: 1 })
        .populate({ path: 'item', select: 'name', match: { user } })
        .lean(),
      Shipment.countDocuments({ user, status: 'in_transit' })
    ]);

    const salesByDay = new Map();
    const salesByItem = new Map();
    const revenueByDay = new Map();
    const itemsById = new Map(items.map(item => [String(item._id), item]));
    for (const { _id: { item, date }, units, snapshottedRevenue, legacyUnits } of sales) {
      const itemId = String(item);
      salesByDay.set(date, (salesByDay.get(date) || 0) + units);
      salesByItem.set(itemId, (salesByItem.get(itemId) || 0) + units);
      if (date >= yesterdayKey) {
        const revenue = snapshottedRevenue + legacyUnits * safeAmount(itemsById.get(itemId)?.unitPrice);
        revenueByDay.set(date, (revenueByDay.get(date) ?? 0) + revenue);
      }
    }

    const profitByDay = new Map();
    for (const sale of recentSales) {
      const item = itemsById.get(String(sale.item));
      const profit = safeAmount(sale.quantitySold) * safeAmount(sale.unitProfitAtSale ?? item?.unitProfit);
      profitByDay.set(sale.date, (profitByDay.get(sale.date) ?? 0) + profit);
    }

    const restocksByDay = new Map(restocks.map(({ _id, units }) => [_id, units]));
    const series = Array.from({ length: days }, (_, index) => {
      const day = addDays(movementStart, index);
      const date = calendarKey(day);
      return { label: dayLabel.format(day), date, sold: salesByDay.get(date) || 0, restocked: restocksByDay.get(date) || 0 };
    });
    const totalSold = series.reduce((sum, { sold }) => sum + sold, 0);
    const totalRestocked = series.reduce((sum, { restocked }) => sum + restocked, 0);

    const counts = { healthy: 0, reorder: 0, critical: 0, noData: 0 };
    const salesHistory = new Set(itemsWithSales.map(String));
    const orderCandidates = [];
    let totalInventoryValue = 0;
    for (const item of items) {
      const itemId = String(item._id);
      const { status, daysLeft, rop } = classifyItem(item, salesByItem.get(itemId) || 0, salesHistory.has(itemId));
      counts[status] += 1;
      totalInventoryValue += safeAmount(item.currentStock) * safeAmount(item.unitPrice);
      if (status === 'critical' || status === 'reorder') {
        orderCandidates.push({ item, status, daysLeft, rop });
      }
    }
    orderCandidates.sort((a, b) => orderPriority[a.status] - orderPriority[b.status]
      || (a.daysLeft - b.daysLeft) || (a.item.name ?? '').localeCompare(b.item.name ?? ''));
    const urgent = orderCandidates[0];
    if (urgent?.item.supplier) {
      await Item.populate(urgent.item, { path: 'supplier', select: 'name leadTimeDays phone email', match: { user } });
    }
    const criticalItems = orderCandidates.filter(item => item.status === 'critical').slice(0, 3).map(({ item }) => item.name);

    const expiryEnd = addDays(today, 8);
    const expiringItems = items.filter(item => item.expiryDate >= today && item.expiryDate < expiryEnd)
      .sort((a, b) => a.expiryDate - b.expiryDate)
      .map(({ _id, name, sku, expiryDate }) => ({ itemId: _id, name, sku, expiryDate }));

    const totalItems = items.length;
    const todaySalesUnits = salesByDay.get(todayKey) || 0;
    const yesterdaySalesUnits = salesByDay.get(yesterdayKey) || 0;
    const todaySalesRevenue = revenueByDay.get(todayKey) ?? 0;
    const yesterdaySalesRevenue = revenueByDay.get(yesterdayKey) ?? 0;
    const revenueChangePct = roundPercent(percentChange(todaySalesRevenue, yesterdaySalesRevenue));
    const todayProfit = profitByDay.get(todayKey) ?? 0;
    const yesterdayProfit = profitByDay.get(yesterdayKey) ?? 0;
    const profitChangePct = roundPercent(percentChange(todayProfit, yesterdayProfit));

    res.json({
      kpis: {
        totalInventoryValue,
        todaySalesRevenue,
        revenueChangePct,
        todayProfit,
        profitChangePct,
        todaySalesUnits,
        salesChangePct: percentChange(todaySalesUnits, yesterdaySalesUnits) ?? 0,
        reorderCount: counts.reorder,
        criticalCount: counts.critical,
        criticalItems
      },
      stockMovement: { range, series, totalSold, totalRestocked, avgVelocity: totalSold / days },
      inventoryHealth: { totalItems, healthyPct: totalItems ? Math.round(counts.healthy / totalItems * 100) : 0, counts },
      dailyActions: {
        orderToday: urgent ? {
          itemId: urgent.item._id,
          name: urgent.item.name,
          sku: urgent.item.sku,
          leadTimeDays: safeAmount(urgent.item.leadTimeDays),
          supplier: urgent.item.supplier ?? null,
          daysLeft: Number.isFinite(urgent.daysLeft) ? urgent.daysLeft : null,
          suggestedQty: Math.max(1, Math.min(Number.MAX_SAFE_INTEGER, Math.ceil(safeAmount(urgent.item.reorderQty) || urgent.rop)))
        } : null,
        arrivingToday: nextShipment ? {
          shipmentId: nextShipment._id,
          shipmentCode: nextShipment.shipmentCode,
          summary: `${safeAmount(nextShipment.quantity)}× ${nextShipment.item?.name ?? 'Deleted Item'}`,
          expectedDate: nextShipment.expectedDate,
          status: nextShipment.status
        } : null,
        expiringSoon: { count: expiringItems.length, items: expiringItems }
      },
      sidebarCounts: { inventory: totalItems, shipments: inTransitCount, hasCritical: counts.critical > 0 }
    });
  } catch (error) {
    next(error);
  }
};
