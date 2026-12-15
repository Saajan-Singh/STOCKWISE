import React, { useEffect, useRef, useState } from 'react';
import { createShipment, getSuppliers } from '../services/api.js';
import { shiftLocalDate } from '../services/localDate.js';
import useApiData from '../services/useApiData.js';
import useLocalToday from '../services/useLocalToday.js';
import { RequestError } from './dashboard/PanelControls.jsx';
import styles from './dashboard/dashboard.module.css';

const loadSuppliers = signal => getSuppliers({ signal });

export default function OrderDialog({ item, quantity, onClose, onPlaced }) {
  const dialog = useRef(null);
  const submitting = useRef(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [arrivalOverride, setArrivalOverride] = useState(null);
  const itemId = item.itemId ?? item._id;
  const supplierId = item.supplier?._id ?? item.supplier;
  const populatedSupplier = item.supplier?.name && Number.isFinite(item.supplier.leadTimeDays) ? item.supplier : null;
  const needsSupplierLookup = !populatedSupplier && item.supplier !== null;
  const { data: suppliers, error: supplierError, refresh } = useApiData(loadSuppliers, needsSupplierLookup);
  const supplier = populatedSupplier
    ?? suppliers?.find(option => option._id === supplierId)
    ?? suppliers?.find(option => option.linkedItems?.some(linkedItem => linkedItem._id === itemId));
  const waitingForSupplier = needsSupplierLookup && !suppliers;
  const supplierLabel = supplier?.name
    ?? (waitingForSupplier ? (supplierError ? 'Supplier unavailable' : 'Loading supplier…') : 'Direct Supplier');
  const today = useLocalToday();
  const leadTime = Math.ceil(supplier?.leadTimeDays ?? item.leadTimeDays ?? 0);
  const expectedDate = waitingForSupplier ? '' : (arrivalOverride ?? shiftLocalDate(new Date(`${today}T12:00:00`), leadTime));
  const defaultQuantity = Number.isFinite(quantity) && quantity > 0
    ? Math.min(Number.MAX_SAFE_INTEGER, Math.ceil(quantity)) : 25;

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  async function placeOrder(event) {
    event.preventDefault();
    if (submitting.current || waitingForSupplier) return;
    const units = Number(new FormData(event.currentTarget).get('quantity'));
    if (!Number.isSafeInteger(units) || units < 1) {
      setError('Enter a positive whole number for the quantity.');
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
      await createShipment({ item: itemId, quantity: units, expectedDate, supplier: supplier?._id });
    } catch (error) {
      setError(error.message || 'Could not place the order. Try again.');
      submitting.current = false;
      setPlacing(false);
      return;
    }
    dialog.current?.close();
    onPlaced?.();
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
          <input name="quantity" type="number" min="1" step="1" defaultValue={defaultQuantity} autoFocus required disabled={placing} />
        </label>
        <label>
          Supplier
          <select name="supplier" disabled={placing || waitingForSupplier}>
            <option value={supplier?._id ?? ''}>{supplierLabel}</option>
          </select>
        </label>
        <label>
          Expected Arrival Date
          <input name="expectedDate" type="date" value={expectedDate} onChange={event => setArrivalOverride(event.target.value)} required disabled={placing || waitingForSupplier} />
        </label>
        {error && <p className={styles.removeError} role="alert">{error}</p>}
        <div className={styles.dialogActions}>
          <button type="button" onClick={() => dialog.current.close()} disabled={placing}>Cancel</button>
          <button type="submit" className={styles.darkButton} disabled={placing || waitingForSupplier}>
            {placing ? 'Placing…' : 'Confirm Order'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
