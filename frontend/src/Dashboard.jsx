import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import OrderDialog from './components/OrderDialog.jsx';
import DailyActionStrip from './components/dashboard/DailyActionStrip.jsx';
import InventoryHealthCard from './components/dashboard/InventoryHealthCard.jsx';
import KpiStrip from './components/dashboard/KpiStrip.jsx';
import { RequestError } from './components/dashboard/PanelControls.jsx';
import styles from './components/dashboard/dashboard.module.css';
import { getDashboardSummary, markShipmentReceived } from './services/api.js';
import useApiData, { dataUpdatedEvent } from './services/useApiData.js';

const StockMovementChart = lazy(() => import('./components/dashboard/StockMovementChart.jsx'));

export function useDashboardSummary(enabled) {
  const [range, setRange] = useState('7d');
  const load = useCallback(signal => getDashboardSummary(range, { signal }), [range]);
  const { data: summary, error, loading, refresh } = useApiData(load, enabled);

  useEffect(() => {
    if (!enabled) return;
    window.addEventListener(dataUpdatedEvent, refresh);
    return () => window.removeEventListener(dataUpdatedEvent, refresh);
  }, [enabled, refresh]);

  return { summary, error, loading, refresh, range, setRange };
}

export default function Dashboard({ summary, error, loading, refresh, range, setRange }) {
  const [receipt, setReceipt] = useState(null);
  const [orderItem, setOrderItem] = useState(null);
  const [orderMessage, setOrderMessage] = useState('');

  useEffect(() => {
    if (receipt?.status !== 'success') return;
    const timer = window.setTimeout(() => setReceipt({ ...receipt, status: 'confirmed' }), 1400);
    return () => window.clearTimeout(timer);
  }, [receipt]);

  async function markReceived(shipment) {
    setReceipt({ shipment, status: 'pending' });
    try {
      await markShipmentReceived(shipment.shipmentId);
    } catch (error) {
      if (error.status === 400 || error.status === 409) {
        setReceipt(null);
        window.dispatchEvent(new CustomEvent(dataUpdatedEvent));
        return;
      }
      setReceipt({ shipment, status: 'error' });
      return;
    }
    setReceipt({ shipment, status: 'success' });
    window.dispatchEvent(new CustomEvent(dataUpdatedEvent));
  }

  const feedback = receipt?.status === 'error' ? (
    <RequestError message="Could not mark the shipment received." onRetry={() => markReceived(receipt.shipment)} />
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
