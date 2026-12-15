import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import OrderDialog from './components/OrderDialog.jsx';
import DailyActionStrip from './components/dashboard/DailyActionStrip.jsx';
import InventoryHealthCard from './components/dashboard/InventoryHealthCard.jsx';
import KpiStrip from './components/dashboard/KpiStrip.jsx';
import { RequestError } from './components/dashboard/PanelControls.jsx';
import styles from './components/dashboard/dashboard.module.css';
import { getDashboardSummary, markShipmentReceived } from './services/api.js';
import useApiData from './services/useApiData.js';
import useLocalToday from './services/useLocalToday.js';

const StockMovementChart = lazy(() => import('./components/dashboard/StockMovementChart.jsx'));

export function useDashboardSummary() {
  const [range, setRange] = useState('7d');
  const today = useLocalToday();
  const load = useCallback(signal => getDashboardSummary(range, { signal, today }), [range, today]);
  const { data: summary, error, loading, refresh } = useApiData(load);

  return { summary, error, loading, refresh, range, setRange, today };
}

export default function Dashboard({ summary, error, loading, refresh, range, setRange, today }) {
  const [receipt, setReceipt] = useState(null);
  const receiving = useRef(false);
  const [orderItem, setOrderItem] = useState(null);
  const [orderMessage, setOrderMessage] = useState('');

  useEffect(() => {
    if (receipt?.status !== 'success') return;
    const timer = window.setTimeout(() => setReceipt({ ...receipt, status: 'confirmed' }), 1400);
    return () => window.clearTimeout(timer);
  }, [receipt]);

  async function markReceived(shipment) {
    if (receiving.current) return;
    receiving.current = true;
    setReceipt({ shipment, status: 'pending' });
    try {
      await markShipmentReceived(shipment.shipmentId);
      setReceipt({ shipment, status: 'success' });
    } catch (error) {
      if (error.status === 400 || error.status === 404) refresh();
      setReceipt({ shipment, status: 'error', message: error.message || 'Could not mark the shipment received.' });
    } finally {
      receiving.current = false;
    }
  }

  const feedback = receipt?.status === 'error' ? (
    <RequestError message={receipt.message} onRetry={() => markReceived(receipt.shipment)} />
  ) : error ? (
    <RequestError message="Could not load dashboard data." onRetry={refresh} />
  ) : null;

  return (
    <div className={styles.dashboard} data-dashboard-overview>
      <KpiStrip kpis={summary?.kpis} yesterdaySales={summary?.stockMovement?.series?.at(-2)?.sold} />
      <div className={`${styles.threeColumnGrid} ${styles.movementGrid}`}>
        <Suspense fallback={<div className={styles.chartLoading} role="status">Loading stock movement…</div>}>
          <StockMovementChart movement={summary?.stockMovement} range={range} onRangeChange={setRange} loading={loading} feedback={feedback} />
        </Suspense>
        <InventoryHealthCard health={summary?.inventoryHealth} />
      </div>
      <DailyActionStrip
        actions={summary?.dailyActions}
        receipt={receipt}
        today={today}
        onReceive={markReceived}
        orderMessage={orderMessage}
        onOrder={item => {
          setOrderMessage('');
          setOrderItem(item);
        }}
      />
      {orderItem && (
        <OrderDialog
          item={orderItem}
          quantity={orderItem.suggestedQty}
          onClose={() => setOrderItem(null)}
          onPlaced={() => setOrderMessage(`Order placed for ${orderItem.name}.`)}
        />
      )}
    </div>
  );
}
