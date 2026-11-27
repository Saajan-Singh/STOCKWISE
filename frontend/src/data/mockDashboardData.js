const inventory = [
  { name: 'Coffee (Arabica Beans)', shortName: 'Coffee', sku: 'COF-ARA-01', stock: 10, unit: 'units', demand: 4.2, rop: 25, days: 2, status: 'critical', orderQty: 40 },
  { name: 'Full Cream Milk (1L)', shortName: 'Milk', sku: 'MLK-FUL-12', stock: 14, unit: 'L', demand: 5, rop: 20, days: 3, status: 'critical', orderQty: 30 },
  { name: 'Green Tea (25 Bags)', sku: 'TEA-GRN-04', stock: 22, unit: 'packs', demand: 3.1, rop: 25, days: 7, status: 'reorder', orderQty: 36 },
  { name: 'Digestive Biscuits', sku: 'BSC-DIG-20', stock: 80, unit: 'packs', demand: 6.5, rop: 30, days: 12, status: 'healthy' },
  { name: 'Refined Cane Sugar', sku: 'SGR-REF-50', stock: 45, unit: 'kg', demand: 2.8, rop: 15, days: 16, status: 'healthy' },
  { name: 'Rolled Oats', sku: 'OAT-ROL-24', stock: 18, unit: 'packs', demand: 2.6, rop: 22, days: 7, status: 'reorder', orderQty: 24 },
  { name: 'Dark Chocolate', sku: 'CHO-DRK-70', stock: 15, unit: 'bars', demand: 1.8, rop: 19, days: 8, status: 'reorder', orderQty: 30 },
  { name: 'Almond Flour', sku: 'FLR-ALM-01', stock: 12, unit: 'kg', demand: 1.3, rop: 16, days: 9, status: 'reorder', orderQty: 20 },
  { name: 'Vanilla Extract', sku: 'VAN-EXT-50', stock: 75, unit: 'bottles', demand: 0.4, rop: 8, days: 188, status: 'healthy' },
  { name: 'Cocoa Powder', sku: 'COC-PWD-10', stock: 48, unit: 'packs', demand: 0.6, rop: 10, days: 80, status: 'healthy' },
  { name: 'Decaf Pods', sku: 'COF-DCF-10', stock: 32, unit: 'boxes', demand: 0.7, rop: 12, days: 46, status: 'healthy' },
  { name: 'Chamomile Tea', sku: 'TEA-CHM-20', stock: 44, unit: 'packs', demand: 1.0, rop: 12, days: 44, status: 'healthy' },
  { name: 'Espresso Blend', sku: 'COF-ESP-25', stock: 52, unit: 'bags', demand: 4.0, rop: 26, days: 13, status: 'healthy' },
  { name: 'Oat Milk (1L)', sku: 'MLK-OAT-01', stock: 36, unit: 'L', demand: 3.4, rop: 18, days: 11, status: 'healthy' },
  { name: 'Hazelnut Syrup', sku: 'SYR-HAZ-25', stock: 28, unit: 'bottles', demand: 1.5, rop: 10, days: 19, status: 'healthy' },
  { name: 'Caramel Syrup', sku: 'SYR-CAR-25', stock: 34, unit: 'bottles', demand: 1.8, rop: 12, days: 19, status: 'healthy' },
  { name: 'Butter Cookies', sku: 'BSC-BTR-18', stock: 48, unit: 'packs', demand: 3.7, rop: 22, days: 13, status: 'healthy' },
  { name: 'Ginger Cookies', sku: 'BSC-GIN-18', stock: 40, unit: 'packs', demand: 2.0, rop: 17, days: 20, status: 'healthy' },
  { name: 'Paper Cups (8 oz)', sku: 'CUP-PPR-08', stock: 180, unit: 'cups', demand: 12, rop: 95, days: 15, status: 'healthy' },
  { name: 'Paper Cups (12 oz)', sku: 'CUP-PPR-12', stock: 160, unit: 'cups', demand: 10, rop: 80, days: 16, status: 'healthy' },
  { name: 'Cup Lids', sku: 'CUP-LID-12', stock: 200, unit: 'lids', demand: 11, rop: 92, days: 18, status: 'healthy' },
  { name: 'Brown Sugar', sku: 'SGR-BRN-01', stock: 24, unit: 'kg', demand: 1.4, rop: 10, days: 17, status: 'healthy' },
  { name: 'Ground Cinnamon', sku: 'SPC-CIN-50', stock: 26, unit: 'jars', demand: 1.2, rop: 9, days: 22, status: 'healthy' },
  { name: 'English Breakfast Tea', sku: 'TEA-EBK-25', stock: 38, unit: 'packs', demand: 2.1, rop: 16, days: 18, status: 'healthy' },
  { name: 'Matcha Powder', sku: 'TEA-MAT-40', stock: 16, unit: 'tins', demand: null, rop: null, days: null, status: 'noData' },
];

function movement(points) {
  return points.map(([label, sold, restocked]) => ({ label, sold, restocked }));
}

export const mockDashboardData = {
  inventory,
  prioritySkus: ['COF-ARA-01', 'MLK-FUL-12', 'TEA-GRN-04', 'BSC-DIG-20', 'SGR-REF-50'],
  inventoryValue: { amount: 142850, change: 4.2 },
  salesToday: { units: 64, yesterday: 57, revenue: 8490 },
  riskBuffer: '24 – 48 HRS',
  reorderThreshold: '16% OF STOCK',
  shipmentToday: { id: 'SHP-104', at: '16:00' },
  dailyActions: {
    orderToday: {
      sku: 'COF-ARA-01',
      name: 'Coffee (Arabica)',
      daysLeft: 2,
      suggestedQuantity: 25,
      unit: 'units',
    },
    arrivingToday: {
      id: 'SHP-104',
      quantity: 50,
      itemName: 'Milk',
      expectedTime: '4:00 PM',
      carrier: 'Metro Express',
    },
    expiringSoon: [
      { sku: 'MLK-FUL-12', name: 'Full Cream Milk', daysLeft: 3 },
      { sku: 'BSC-DIG-20', name: 'Biscuits', daysLeft: 5 },
    ],
  },
  movement: {
    '7D': movement([
      ['MON', 51, 0], ['TUE', 57, 79], ['WED', 47, 0], ['THU', 62, 90],
      ['FRI', 71, 0], ['SAT', 46, 82], ['TODAY', 64, 100],
    ]),
    '30D': movement([
      ['01', 42, 0], ['02', 56, 120], ['03', 50, 0], ['04', 68, 0], ['05', 74, 110],
      ['06', 45, 0], ['07', 60, 0], ['08', 58, 125], ['09', 65, 0], ['10', 62, 0],
      ['11', 71, 98], ['12', 82, 0], ['13', 34, 0], ['14', 58, 115], ['15', 66, 0],
      ['16', 53, 0], ['17', 58, 97], ['18', 69, 0], ['19', 76, 132], ['20', 60, 0],
      ['21', 42, 0], ['22', 61, 104], ['23', 73, 0], ['24', 51, 0], ['25', 57, 79],
      ['26', 47, 0], ['27', 62, 90], ['28', 71, 0], ['29', 46, 82], ['TODAY', 64, 100],
    ]),
  },
  movers: {
    fast: {
      revenueShare: 68,
      items: [
        { name: 'Digestive Biscuits', sku: 'BSC-DIG-20', units: 46 },
        { name: 'Full Cream Milk', sku: 'MLK-FUL-12', units: 35 },
        { name: 'Coffee Arabica', sku: 'COF-ARA-01', units: 29 },
        { name: 'Green Tea 25s', sku: 'TEA-GRN-04', units: 21 },
      ],
    },
    slow: {
      revenueShare: 5,
      items: [
        { name: 'Vanilla Extract', sku: 'VAN-EXT-50', units: 2 },
        { name: 'Cocoa Powder', sku: 'COC-PWD-10', units: 4 },
        { name: 'Decaf Pods', sku: 'COF-DCF-10', units: 5 },
        { name: 'Chamomile Tea', sku: 'TEA-CHM-20', units: 7 },
      ],
    },
  },
  feeds: {
    activity: [
      { id: 'sale-9281', time: '10m ago', title: 'Logged sale', highlight: '4× Coffee Arabica', detail: 'Invoice #INV-9281 · Stock updated to 10 units', tone: 'reorder' },
      { id: 'shipment-104', time: '2h ago', title: 'Shipment #SHP-104 arriving today', detail: '50× Full Cream Milk · Carrier: Metro Express', tone: 'critical' },
      { id: 'restock-8841', time: '5h ago', title: 'Restocked', highlight: '30× Digestive Biscuits', detail: 'PO #PO-8841 verified & checked into Aisle A-12', tone: 'healthy' },
      { id: 'alert-1', time: '1d ago', title: 'System Alert: Reorder point triggered', detail: 'Green Tea fell below threshold (22 < 25)', tone: 'noData' },
      { id: 'sale-9277', time: '1d ago', title: 'Logged sale', highlight: '8× Green Tea', detail: 'Invoice #INV-9277 · Posted by inventory operator', tone: 'reorder' },
      { id: 'restock-8826', time: '2d ago', title: 'Restocked', highlight: '24 kg Refined Cane Sugar', detail: 'PO #PO-8826 verified & checked into Aisle B-06', tone: 'healthy' },
    ],
    shipments: [
      { id: 'shipment-104', time: 'Today', title: 'Shipment #SHP-104', highlight: 'Arriving at 16:00', detail: '50× Full Cream Milk · Carrier: Metro Express', tone: 'critical', active: true },
      { id: 'shipment-108', time: 'Tomorrow', title: 'Shipment #SHP-108', highlight: 'In transit', detail: '40× Coffee Arabica · Carrier: Westline Logistics', tone: 'reorder', active: true },
      { id: 'shipment-109', time: 'In 2 days', title: 'Shipment #SHP-109', highlight: 'Dispatched', detail: '36× Green Tea · Carrier: Metro Express', tone: 'noData', active: false },
      { id: 'shipment-102', time: '5h ago', title: 'Shipment #SHP-102', highlight: 'Received', detail: '30× Digestive Biscuits · Aisle A-12', tone: 'healthy', active: false },
    ],
  },
};
