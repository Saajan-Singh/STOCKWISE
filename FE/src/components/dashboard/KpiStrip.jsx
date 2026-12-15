import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './PanelControls.jsx';
import styles from './dashboard.module.css';

export default function KpiStrip({ kpis, yesterdaySales }) {
  const revenue = kpis?.todaySalesRevenue;
  const revenueChange = kpis?.revenueChangePct;
  const profit = kpis?.todayProfit;
  const profitChange = kpis?.profitChangePct;
  const salesChange = yesterdaySales > 0 && Number.isFinite(kpis?.salesChangePct) ? Math.round(kpis.salesChangePct) : null;
  const criticalCount = kpis?.criticalCount || 0;
  const needsReorderTotal = (kpis?.reorderCount || 0) + criticalCount;
  const cards = [
    {
      label: "Today's Sales Revenue",
      icon: 'account_balance_wallet',
      metric: revenue == null ? undefined : <><span className={styles.kpiCurrency}>₹</span>{revenue.toLocaleString('en-IN')}</>,
      change: revenueChange,
      changeDigits: 1,
      detail: revenue == null ? '—' : revenueChange == null ? '— vs yesterday' : 'vs yesterday',
    },
    {
      label: "Today's Profit",
      icon: 'currency_rupee',
      metric: profit == null ? undefined : <><span className={styles.kpiCurrency}>₹</span>{profit.toLocaleString('en-IN')}</>,
      change: profitChange,
      changeDigits: 1,
      detail: profit == null ? '—' : profitChange == null ? '— vs yesterday' : 'vs yesterday',
      tone: profit < 0 ? 'critical' : undefined,
    },
    {
      label: "Today's Sales",
      icon: 'trending_up',
      metric: kpis?.todaySalesUnits,
      unit: kpis ? 'units' : undefined,
      change: salesChange,
      detail: !kpis ? '—' : salesChange === null ? 'No sales yesterday' : 'vs yesterday',
    },
    {
      label: 'Items Needing Reorder',
      icon: 'production_quantity_limits',
      metric: kpis ? needsReorderTotal : undefined,
      detail: (
        <>
          At or below ROP
          {criticalCount > 0 && (
            <>{' · '}<strong className={styles.kpiChange} data-tone="critical">{criticalCount} critical</strong></>
          )}
        </>
      ),
      tone: needsReorderTotal ? 'reorder' : undefined,
      to: '/inventory',
    },
  ];

  return (
    <section className={styles.kpiStrip} aria-label="Inventory metrics">
      {cards.map(card => {
        const Card = card.to ? Link : 'article';
        return (
          <Card className={styles.kpiCard} to={card.to} data-tone={card.tone} key={card.label}>
            <h2>{card.label}<Icon name={card.icon} /></h2>
            <div className={styles.kpiBottom}>
              <p className={styles.kpiFigure}>
                {card.metric ?? '—'}{card.unit && <small className={styles.kpiUnit}> {card.unit}</small>}
              </p>
              <p className={styles.kpiDetail}>
                {Number.isFinite(card.change) && (
                  <>
                    <strong className={styles.kpiChange} data-tone={card.change < 0 ? 'critical' : 'healthy'}>
                      {card.change >= 0 ? '+' : ''}{card.change.toFixed(card.changeDigits)}%
                    </strong>{' '}
                  </>
                )}
                {card.detail}
              </p>
            </div>
          </Card>
        );
      })}
    </section>
  );
}
