import React, { lazy, Suspense, useMemo } from 'react';
import DailyActionStrip from './components/dashboard/DailyActionStrip.jsx';
import InventoryHealthCard from './components/dashboard/InventoryHealthCard.jsx';
import KpiStrip from './components/dashboard/KpiStrip.jsx';
import styles from './components/dashboard/dashboard.module.css';
import { mockDashboardData } from './data/mockDashboardData.js';

const StockMovementChart = lazy(() => import('./components/dashboard/StockMovementChart.jsx'));

export default function Dashboard({ summary = mockDashboardData }) {
  const { inventory, inventoryValue, salesToday, movement, riskBuffer, dailyActions } = summary;
  const counts = useMemo(() => {
    const result = { healthy: 0, reorder: 0, critical: 0, noData: 0 };
    inventory.forEach(item => { result[item.status] += 1; });
    return result;
  }, [inventory]);
  const criticalItems = useMemo(() => inventory.filter(item => item.status === 'critical'), [inventory]);

  return (
    <div className={styles.dashboard} data-dashboard-overview>
      <KpiStrip value={inventoryValue} sales={salesToday} counts={counts} criticalItems={criticalItems} />
      <div className={`${styles.threeColumnGrid} ${styles.movementGrid}`}>
        <Suspense fallback={<div className={styles.chartLoading} role="status">Loading stock movement…</div>}>
          <StockMovementChart datasets={movement} />
        </Suspense>
        <InventoryHealthCard counts={counts} total={inventory.length} riskBuffer={riskBuffer} />
      </div>
      <DailyActionStrip {...dailyActions} />
    </div>
  );
}
