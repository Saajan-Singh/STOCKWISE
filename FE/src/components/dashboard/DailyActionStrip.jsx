import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './PanelControls.jsx';
import styles from './dashboard.module.css';

function ActionCard({ title, icon, tone, primary, status, children }) {
  return (
    <article className={`${styles.panel} ${styles.dailyCard}`} data-tone={tone}>
      <div>
        <h2 className={styles.dailyLabel}><Icon name={icon} />{title}</h2>
        <p className={styles.dailyPrimary}>{primary}</p>
        {status !== undefined && <p className={styles.orderPlaced} role="status">{status}</p>}
      </div>
      {children}
    </article>
  );
}

export default function DailyActionStrip({ actions, receipt, today, onReceive, onOrder, orderMessage }) {
  const { orderToday, arrivingToday, expiringSoon } = actions ?? {};
  const submitting = receipt?.status === 'pending';
  const received = receipt?.status === 'success'
    || (receipt?.status === 'confirmed' && arrivingToday?.shipmentId === receipt.shipment.shipmentId);
  const shipment = submitting || received ? receipt.shipment : arrivingToday;
  const expectedDate = shipment?.expectedDate;
  let deliveryTitle = 'Arriving today';
  if (expectedDate && expectedDate < today) deliveryTitle = 'Overdue delivery';
  if (expectedDate && expectedDate > today) deliveryTitle = 'Next delivery';
  const expiryCount = expiringSoon?.count ?? 0;
  const expiryDetail = expiryCount === 1 ? '1 Item Expiring Soon' : `${expiryCount} Items Expiring Soon`;

  return (
    <section className={`${styles.threeColumnGrid} ${styles.dailyStrip}`} aria-label="Daily actions">
      <ActionCard
        title="Order today"
        icon="priority_high"
        tone="critical"
        primary={orderToday?.name ?? (actions ? 'All stock healthy' : '—')}
        status={orderMessage}
      >
        {orderToday && (
          <button
            className={`${styles.dailyControl} ${styles.dailyOrder}`}
            type="button"
            onClick={() => onOrder(orderToday)}
            aria-haspopup="dialog"
            aria-label={`Order ${orderToday.name}`}
          >
            Order <span aria-hidden="true">→</span>
          </button>
        )}
      </ActionCard>
      <ActionCard
        title={deliveryTitle}
        icon="local_shipping"
        tone={received ? 'healthy' : undefined}
        primary={shipment ? (
          <>
            #{shipment.shipmentCode} • {shipment.summary}
            {expectedDate && expectedDate !== today && <> • <time dateTime={expectedDate}>{expectedDate}</time></>}
          </>
        ) : actions ? 'No deliveries due' : '—'}
      >
        {shipment && (
          <button
            type="button"
            className={`${styles.dailyControl} ${styles.dailyReceive}`}
            onClick={() => onReceive(shipment)}
            disabled={submitting || received}
            aria-live="polite"
          >
            {received ? 'Received ✓' : submitting ? 'Receiving…' : 'Mark received'}
          </button>
        )}
      </ActionCard>
      <ActionCard
        title="Expiring soon"
        icon="schedule"
        tone="reorder"
        primary={!actions ? '—' : expiryCount ? expiryDetail : 'No items expiring soon'}
      >
        <Link className={`${styles.dailyControl} ${styles.dailyView}`} to="/inventory" aria-label="View inventory">
          View <span aria-hidden="true">→</span>
        </Link>
      </ActionCard>
    </section>
  );
}
