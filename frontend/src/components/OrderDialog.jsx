import React, { useEffect, useRef, useState } from 'react';
import { createShipment, getSuppliers } from '../services/api.js';
import { shiftLocalDate } from '../services/localDate.js';
import useApiData, { dataUpdatedEvent } from '../services/useApiData.js';
import { RequestError } from './dashboard/PanelControls.jsx';
import styles from './dashboard/dashboard.module.css';

const loadSuppliers = signal => getSuppliers({ signal });

export default function OrderDialog({ item, quantity, onClose, onPlaced }) {
  const dialog = useRef(null);
  const submitting = useRef(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [supplierId, setSupplierId] = useState(item.supplier?._id ?? '');
  const [arrivalOverride, setArrivalOverride] = useState(null);
  const { data: suppliers, error: supplierError, refresh } = useApiData(loadSuppliers);
  const options = suppliers ?? (item.supplier ? [item.supplier] : []);
  const supplier = options.find(option => option._id === supplierId);
  const leadTime = supplier ? Math.ceil(supplier.leadTimeDays) : (item.leadTimeDays ?? 0);
  const expectedDate = arrivalOverride ?? shiftLocalDate(new Date(), leadTime);

  useEffect(() => {
    dialog.current.showModal();
    window.addEventListener(dataUpdatedEvent, refresh);
    return () => window.removeEventListener(dataUpdatedEvent, refresh);
  }, [refresh]);

  async function placeOrder(event) {
    event.preventDefault();
    if (submitting.current) return;
    const units = Number(new FormData(event.currentTarget).get('quantity'));
    if (!Number.isFinite(units) || units < 1) {
      setError('Enter a quantity of at least 1.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expectedDate)) {
      setError('Enter a valid expected arrival date.');
      return;
    }

    submitting.current = true;
    setPlacing(true);
    setError('');
    try {
      await createShipment({ item: item.itemId, quantity: units, expectedDate, supplierName: supplier?.name });
    } catch (error) {
      setError(error.message || 'Could not place the order. Try again.');
      submitting.current = false;
      setPlacing(false);
      return;
    }
    dialog.current?.close();
    onPlaced?.();
    window.dispatchEvent(new CustomEvent(dataUpdatedEvent));
  }

  return (
    <dialog
      ref={dialog}
      className={`${styles.restockDialog} ${styles.formDialog}`}
      aria-labelledby="order-heading"
      onCancel={event => { if (submitting.current) event.preventDefault(); }}
      onClose={onClose}
    >
      <h2 id="order-heading">Order {item.name}</h2>
      <p className={styles.dialogSku}>{item.sku}</p>
      {supplierError && <RequestError message="Could not load suppliers." onRetry={refresh} />}
      <form className={styles.dialogForm} onSubmit={placeOrder} noValidate>
        <label>
          Quantity to Reorder
          <input name="quantity" type="number" min="1" step="any" defaultValue={quantity || 25} autoFocus required disabled={placing} />
        </label>
        <label>
          Supplier
          <select
            name="supplier"
            value={supplier?._id ?? ''}
            disabled={placing}
            onChange={event => {
              setSupplierId(event.target.value);
              setArrivalOverride(null);
            }}
          >
            <option value="">Direct Supplier</option>
            {options.map(option => <option key={option._id} value={option._id}>{option.name}</option>)}
          </select>
        </label>
        <label>
          Expected Arrival Date
          <input name="expectedDate" type="date" value={expectedDate} onChange={event => setArrivalOverride(event.target.value)} required disabled={placing} />
        </label>
        {error && <p className={styles.removeError} role="alert">{error}</p>}
        <div className={styles.dialogActions}>
          <button type="button" onClick={() => dialog.current.close()} disabled={placing}>Cancel</button>
          <button type="submit" className={styles.darkButton} disabled={placing}>
            {placing ? 'Placing…' : 'Confirm Order'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
