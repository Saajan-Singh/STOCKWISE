import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './PanelControls.jsx';
import styles from './dashboard.module.css';

function ActionCard({ title, icon, tone, primary, children }) {
  return (
    <article className={`${styles.panel} ${styles.dailyCard}`} data-tone={tone}>
      <div>
        <h2 className={styles.dailyLabel}><Icon name={icon} />{title}</h2>
        <p className={styles.dailyPrimary}>{primary}</p>
      </div>
      {children}
    </article>
  );
}

export default function DailyActionStrip({ orderToday, arrivingToday, expiringSoon = [] }) {
  const [receivedShipmentId, setReceivedShipmentId] = useState(null);
  const received = arrivingToday?.id === receivedShipmentId;
  const expiryCount = expiringSoon.length;

  return (
    <section className={`${styles.threeColumnGrid} ${styles.dailyStrip}`} aria-label="Daily actions">
      <ActionCard
        title="Order today"
        icon="priority_high"
        tone="critical"
        primary={orderToday?.name ?? 'No orders due'}
      >
        {orderToday && (
          <Link
            className={`${styles.dailyControl} ${styles.dailyOrder}`}
            to="/inventory"
            state={{ orderDraft: { sku: orderToday.sku, quantity: orderToday.suggestedQuantity } }}
            aria-label={`Order ${orderToday.name}`}
          >
            Order <span aria-hidden="true">→</span>
          </Link>
        )}
      </ActionCard>
      <ActionCard
        title="Arriving today"
        icon="local_shipping"
        tone={received ? 'healthy' : undefined}
        primary={arrivingToday ? `#${arrivingToday.id} • ${arrivingToday.quantity}× ${arrivingToday.itemName}` : 'No deliveries expected'}
      >
        {arrivingToday && (
          <button
            type="button"
            className={`${styles.dailyControl} ${styles.dailyReceive}`}
            onClick={() => setReceivedShipmentId(arrivingToday.id)}
            disabled={received}
            aria-live="polite"
          >
            {received ? 'Received ✓' : 'Mark received'}
          </button>
        )}
      </ActionCard>
      <ActionCard
        title="Expiring soon"
        icon="schedule"
        tone="reorder"
        primary={expiryCount === 1 ? '1 Item Expiring Soon' : `${expiryCount} Items Expiring Soon`}
      >
        <Link className={`${styles.dailyControl} ${styles.dailyView}`} to="/inventory" aria-label="View inventory">
          View <span aria-hidden="true">→</span>
        </Link>
      </ActionCard>
    </section>
  );
}
