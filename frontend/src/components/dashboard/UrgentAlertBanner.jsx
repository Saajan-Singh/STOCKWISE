import React from 'react';
import { Icon } from './PanelControls.jsx';
import styles from './dashboard.module.css';

export default function UrgentAlertBanner({ criticalItems, shipment, onRestock }) {
  const total = criticalItems.length;
  const itemNames = criticalItems.map(item => item.shortName ?? item.name).join(', ');

  return (
    <section className={styles.alertBanner} aria-label="Inventory alerts" data-urgent={total > 0}>
      <div className={styles.alertBody}>
        <Icon name={total ? 'warning' : 'check_circle'} />
        <strong>{total ? `${total} ${total === 1 ? 'item will' : 'items will'} run out within 3 days (${itemNames})` : 'No items at risk of running out within 3 days'}</strong>
        {shipment && <span className={styles.shipmentNotice}>1 shipment arriving today (#{shipment.id} @ {shipment.at})</span>}
      </div>
      {total > 0 && (
        <div className={styles.alertAction}>
          <button type="button" className={styles.darkButton} onClick={() => onRestock(criticalItems)}>Create restock order <span aria-hidden="true">→</span></button>
        </div>
      )}
    </section>
  );
}
