import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './PanelControls.jsx';
import styles from './dashboard.module.css';

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export default function KpiStrip({ value, sales, counts, criticalItems }) {
  const salesChange = sales.yesterday ? Math.round((sales.units / sales.yesterday - 1) * 100) : null;
  const criticalNames = criticalItems.map(item => item.shortName ?? item.name).join(' • ');
  const cards = [
    {
      label: 'Total Inventory Value',
      icon: 'account_balance_wallet',
      metric: rupees.formatToParts(value.amount).map(({ type, value: part }) => (
        type === 'currency' ? <span className={styles.kpiCurrency} key={type}>{part}</span> : part
      )),
      change: value.change,
      detail: 'vs last month',
    },
    {
      label: "Today's Sales",
      icon: 'trending_up',
      metric: sales.units,
      unit: 'units',
      change: salesChange,
      detail: salesChange === null ? 'No sales yesterday' : 'vs yesterday',
    },
    {
      label: 'Items Needing Reorder',
      icon: 'production_quantity_limits',
      metric: counts.reorder,
      detail: 'At or below ROP',
      tone: counts.reorder ? 'reorder' : undefined,
      to: '/inventory',
    },
    {
      label: 'Critical Stock Level',
      icon: 'warning',
      metric: counts.critical,
      detail: criticalNames || 'No critical items',
      detailTone: criticalNames ? 'critical' : undefined,
      tone: counts.critical ? 'critical' : undefined,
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
                {card.metric}{card.unit && <small className={styles.kpiUnit}> {card.unit}</small>}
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
