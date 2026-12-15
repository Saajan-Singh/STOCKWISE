import { useEffect, useId, useRef, useState } from 'react';
import AddItemSupplierField from './AddItemSupplierField.jsx';
import { Icon } from './dashboard/PanelControls.jsx';
import { createItem, createSale } from '../services/api.js';
import { localDateKey } from '../services/localDate.js';
import useLocalToday from '../services/useLocalToday.js';

function WorkspaceDialog({ title, label, pendingLabel, icon, onClose, save, children }) {
  const titleId = useId();
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  function dismiss() {
    if (!submitting.current) onClose();
  }

  useEffect(() => {
    function dismissOnEscape(event) {
      if (event.key === 'Escape' && !submitting.current) onClose();
    }
    document.addEventListener('keydown', dismissOnEscape);
    return () => document.removeEventListener('keydown', dismissOnEscape);
  }, [onClose]);

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    const data = new FormData(event.currentTarget);
    submitting.current = true;
    setPending(true);
    setError('');
    try {
      await save(data);
      onClose();
    } catch (failure) {
      setError(failure.message || 'Could not save. Please try again.');
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <div
      className="modal-backdrop is-open"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={event => { if (event.target === event.currentTarget) dismiss(); }}
    >
      <div className="modal-card">
        <div className="modal-card__header">
          <h2 className="modal-card__title" id={titleId}>{title}</h2>
          <button className="modal-card__close" type="button" aria-label="Close" onClick={dismiss} disabled={pending}>
            <Icon name="close" />
          </button>
        </div>
        <form className="modal-card__body" onSubmit={submit} noValidate>
          {children}
          <div className="modal-error" role="alert">{error}</div>
          <button className="modal-submit" type="submit" disabled={pending}>
            {pending ? pendingLabel : <><Icon name={icon} /> {label}</>}
          </button>
        </form>
      </div>
    </div>
  );
}

function ModalInput({ name, label, ...input }) {
  return (
    <div className="modal-field">
      <label className="modal-field__label" htmlFor={name}>{label}</label>
      <input className="modal-field__input" id={name} name={name} {...input} />
    </div>
  );
}

function requiredNonnegative(value, label) {
  const number = Number(value);
  if (value === '' || value === null || !Number.isFinite(number)) {
    throw new Error(label + ' must be a number.');
  }
  if (number < 0) throw new Error(label + ' cannot be negative.');
  if (number > Number.MAX_SAFE_INTEGER) throw new Error(label + ' exceeds the safe numeric range.');
  return number;
}

function saveItem(form) {
  const name = form.get('item-name').trim();
  const sku = form.get('item-sku').trim();
  if (!name) throw new Error('Item name is required.');
  if (!sku) throw new Error('SKU is required.');
  const currentStock = requiredNonnegative(form.get('item-stock'), 'Starting stock');
  const leadTimeDays = requiredNonnegative(form.get('item-lead'), 'Lead time');
  const safetyStock = requiredNonnegative(form.get('item-safety'), 'Safety stock');
  const unitPrice = requiredNonnegative(form.get('item-unit-price') || '0', 'Unit price');
  const unitProfit = requiredNonnegative(form.get('item-unit-profit') || '0', 'Profit per unit');
  const reorderQty = requiredNonnegative(form.get('item-reorder-qty') || '0', 'Reorder quantity');

  return createItem({
    name,
    sku,
    currentStock,
    leadTimeDays,
    safetyStock,
    reorderQty,
    unitPrice,
    unitProfit,
    expiryDate: form.get('item-expiry-date') || null,
    supplier: form.get('item-supplier') || null,
  });
}

export function AddItemDialog({ onClose }) {
  return (
    <WorkspaceDialog
      title="Add Inventory Item"
      label="Add Item"
      pendingLabel="Saving..."
      icon="add"
      onClose={onClose}
      save={saveItem}
    >
      <ModalInput label="Item Name" name="item-name" type="text" placeholder="e.g. Organic Coffee Beans" required />
      <ModalInput label="SKU" name="item-sku" type="text" placeholder="e.g. COF-ORG-01" required />
      <div className="modal-field-row">
        <ModalInput label="Starting Stock" name="item-stock" type="number" placeholder="100" min="0" required />
        <ModalInput label="Lead Time (days)" name="item-lead" type="number" placeholder="7" min="0" required />
      </div>
      <div className="modal-field-row">
        <ModalInput label="Safety Stock" name="item-safety" type="number" placeholder="20" min="0" required />
        <ModalInput label="Reorder Qty" name="item-reorder-qty" type="number" placeholder="50" min="0" />
      </div>
      <div className="modal-field-row">
        <ModalInput label="Unit Price (₹)" name="item-unit-price" type="number" placeholder="0" min="0" step="0.01" />
        <ModalInput label="Profit per Unit (₹)" name="item-unit-profit" type="number" placeholder="0" min="0" step="0.01" />
      </div>
      <ModalInput label="Expiry Date" name="item-expiry-date" type="date" />
      <AddItemSupplierField />
    </WorkspaceDialog>
  );
}

function saveSale(form) {
  const itemId = form.get('sale-item-id');
  const quantitySold = Number(form.get('sale-qty'));
  const date = form.get('sale-date');
  if (!itemId) throw new Error('Please select an item.');
  if (!Number.isSafeInteger(quantitySold) || quantitySold <= 0) throw new Error('Quantity must be a positive whole number.');
  if (!date) throw new Error('Date is required.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Date must be in YYYY-MM-DD format.');
  if (date > localDateKey(new Date())) throw new Error('Sale date cannot be in the future.');
  return createSale({ itemId, quantitySold, date });
}

export function LogSaleDialog({ onClose, items }) {
  const [itemId, setItemId] = useState('');
  const [date, setDate] = useState(null);
  const today = useLocalToday();
  const selected = items.data?.some(item => item._id === itemId) ? itemId : '';

  return (
    <WorkspaceDialog
      title="Log a Sale"
      label="Log Sale"
      pendingLabel="Logging..."
      icon="add_shopping_cart"
      onClose={onClose}
      save={saveSale}
    >
      <div className="modal-field">
        <label className="modal-field__label" htmlFor="sale-item-id">Item</label>
        <select
          className="modal-field__select"
          id="sale-item-id"
          name="sale-item-id"
          value={selected}
          onChange={event => setItemId(event.target.value)}
          aria-busy={items.loading}
          required
        >
          <option value="" disabled>Select Item</option>
          {items.data?.map(item => (
            <option key={item._id} value={item._id}>{item.name} ({item.sku})</option>
          ))}
        </select>
        {items.error && <p className="modal-error" role="status">Could not load items. Reopen this form to retry.</p>}
      </div>
      <div className="modal-field-row">
        <ModalInput label="Quantity Sold" name="sale-qty" type="number" placeholder="10" min="1" required />
        <ModalInput
          label="Date"
          name="sale-date"
          type="date"
          value={date ?? today}
          max={today}
          onChange={event => setDate(event.target.value)}
          required
        />
      </div>
    </WorkspaceDialog>
  );
}
