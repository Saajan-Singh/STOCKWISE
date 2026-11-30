import React, { useEffect, useState } from 'react';
import { PanelHeader, RequestError } from '../components/dashboard/PanelControls.jsx';
import styles from '../components/dashboard/dashboard.module.css';
import { getShipments, markShipmentNotReceived, markShipmentReceived } from '../services/api.js';
import useApiData, { dataUpdatedEvent } from '../services/useApiData.js';

const columns = ['Expected Date', 'Shipment', 'Item', 'Quantity', 'Supplier', 'Actions'];
const loadShipments = signal => getShipments({ signal });

function ShipmentRow({ shipment, onRefresh }) {
  const [update, setUpdate] = useState(null);
  const status = update?.status ?? shipment.status;
  const pending = Boolean(update?.pending);

  async function updateStatus(request) {
    if (pending) return;
    setUpdate({ pending: true });
    try {
      const { shipment: updatedShipment } = await request(shipment._id);
      setUpdate({ status: updatedShipment.status });
      window.dispatchEvent(new CustomEvent(dataUpdatedEvent));
    } catch (error) {
      setUpdate({ error: error.message || 'Could not update the shipment. Try again.' });
      if (error.status === 400 || error.status === 404) onRefresh();
    }
  }

  return (
    <tr>
      <td><time dateTime={shipment.expectedDate}>{shipment.expectedDate}</time></td>
      <th scope="row">{shipment.shipmentCode}</th>
      <td>{shipment.item?.name ?? 'Removed Item'}</td>
      <td className={styles.stockCell}>{shipment.quantity} units</td>
      <td>{shipment.supplierName || '—'}</td>
      <td>
        {status === 'in_transit' ? (
          <>
            <div className={styles.shipmentActions} role="group" aria-label="In-transit shipment actions" aria-busy={pending}>
              <button
                type="button"
                className={styles.shipmentReceive}
                disabled={pending}
                onClick={() => updateStatus(markShipmentReceived)}
              >
                Received
              </button>
              <button
                type="button"
                className={styles.shipmentNotReceived}
                disabled={pending}
                onClick={() => updateStatus(markShipmentNotReceived)}
              >
                Not received
              </button>
            </div>
            {update?.error && <p className={styles.shipmentActionError} role="alert">{update.error}</p>}
          </>
        ) : (
          <span className={styles.shipmentStatusBadge} data-status={status} role="status">
            {status === 'received' ? 'Received ✓' : 'Not received'}
          </span>
        )}
      </td>
    </tr>
  );
}

export default function Shipments() {
  const { data: shipments, error, refresh } = useApiData(loadShipments);

  useEffect(() => {
    window.addEventListener(dataUpdatedEvent, refresh);
    return () => window.removeEventListener(dataUpdatedEvent, refresh);
  }, [refresh]);

  return (
    <div className={styles.dashboard}>
      {error && <RequestError message={shipments ? 'Could not refresh shipments.' : 'Could not load shipments.'} onRetry={refresh} />}
      <section className={styles.panel} aria-labelledby="shipments-heading">
        <PanelHeader id="shipments-heading" title="Shipments" icon="local_shipping" />
        {shipments?.length > 0 && (
          <div className={styles.tableScroll}>
            <table className={styles.watchlist} aria-labelledby="shipments-heading">
              <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
              <tbody>
                {shipments.map(shipment => <ShipmentRow key={shipment._id} shipment={shipment} onRefresh={refresh} />)}
              </tbody>
            </table>
          </div>
        )}
        {!shipments && !error && <p className={styles.panelFooter} role="status">Loading shipments…</p>}
        {shipments?.length === 0 && <p className={styles.panelFooter}>No shipments yet.</p>}
      </section>
    </div>
  );
}
