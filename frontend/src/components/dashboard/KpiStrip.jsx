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
  const criticalNames = criticalItems.map(item => item.shortName ?? item.name).join(', ');
  const cards = [
    {
      label: 'Total Inventory Value',
      icon: 'account_balance_wallet',
      metric: rupees.format(value.amount),
      detail: `${value.change >= 0 ? '+' : ''}${value.change}% vs last month`,
      detailTone: value.change >= 0 ? 'healthy' : 'critical',
    },
    {
      label: "Today's Sales",
      icon: 'trending_up',
      metric: sales.units,
      unit: 'units',
      detail: salesChange === null ? 'No sales yesterday' : `${salesChange >= 0 ? '+' : ''}${salesChange}% vs yesterday`,
      detailTone: salesChange === null ? undefined : salesChange < 0 ? 'critical' : 'healthy',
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
            <div className={styles.kpiInner}>
              <h2>{card.label}<Icon name={card.icon} /></h2>
              <p className={styles.kpiFigure}>{card.metric}{card.unit && <small> {card.unit}</small>}</p>
              <p className={styles.kpiDetail} data-tone={card.detailTone}>{card.detail}</p>
            </div>
          </Card>
        );
      })}
    </section>
  );
}
