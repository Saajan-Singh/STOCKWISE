import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './PanelControls.jsx';
import styles from './dashboard.module.css';

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export default function KpiStrip({ kpis, yesterdaySales }) {
  const salesChange = yesterdaySales ? Math.round(kpis.salesChangePct) : null;
  const criticalNames = kpis?.criticalItems?.join(' • ');
  const cards = [
    {
      label: 'Total Inventory Value',
      icon: 'account_balance_wallet',
      metric: kpis && rupees.formatToParts(kpis.totalInventoryValue).map(({ type, value: part }) => (
        type === 'currency' ? <span className={styles.kpiCurrency} key={type}>{part}</span> : part
      )),
      detail: '—',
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
      metric: kpis?.reorderCount,
      detail: 'At or below ROP',
      tone: kpis?.reorderCount ? 'reorder' : undefined,
      to: '/inventory',
    },
    {
      label: 'Critical Stock Level',
      icon: 'warning',
      metric: kpis?.criticalCount,
      detail: !kpis ? '—' : criticalNames || 'No critical items',
      detailTone: criticalNames ? 'critical' : undefined,
      tone: kpis?.criticalCount ? 'critical' : undefined,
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
              <p className={styles.kpiDetail} data-tone={card.detailTone}>
                {card.change != null && (
                  <>
                    <strong className={styles.kpiChange} data-tone={card.change < 0 ? 'critical' : 'healthy'}>
                      {card.change >= 0 ? '+' : ''}{card.change}%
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
