import React, { useEffect, useRef, useState } from 'react';
import PageHeader, { PageSearch } from '../components/PageHeader.jsx';
import headerStyles from '../components/PageHeader.module.css';
import { Icon, RequestError } from '../components/dashboard/PanelControls.jsx';
import dashboard from '../components/dashboard/dashboard.module.css';
import { createSupplier, deleteSupplier, getItems, getSuppliers, updateSupplier } from '../services/api.js';
import useApiData, { dataUpdatedEvent } from '../services/useApiData.js';
import styles from './Suppliers.module.css';

const columns = ['Supplier Name', 'Contact', 'Lead Time', 'Linked SKUs', 'Actions'];
const number = new Intl.NumberFormat('en-IN');

async function loadDirectory(signal) {
  const [suppliers, items] = await Promise.all([getSuppliers({ signal }), getItems({ signal })]);
  return { suppliers, items };
}

function SupplierForm({ supplier, items, onClose, onSaved }) {
  const dialog = useRef(null);
  const [selected, setSelected] = useState(() => new Set(supplier?.linkedItems.map(item => item._id)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  function toggleItem(itemId) {
    setSelected(previous => {
      const next = new Set(previous);
      if (!next.delete(itemId)) next.add(itemId);
      return next;
    });
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const name = fields.get('name').trim();
    if (!name) {
      setError('Enter a supplier name.');
      return;
    }
    const payload = {
      name,
      phone: fields.get('phone').trim(),
      email: fields.get('email').trim(),
      leadTimeDays: Number(fields.get('leadTimeDays')),
      linkedItemIds: [...selected],
    };

    setSaving(true);
    setError('');
    try {
      if (supplier) await updateSupplier(supplier._id, payload);
      else await createSupplier(payload);
    } catch (error) {
      setError(error.message || 'Could not save the supplier.');
      setSaving(false);
      return;
    }
    dialog.current?.close();
    onSaved();
  }

  return (
    <dialog
      ref={dialog}
      className={`${dashboard.restockDialog} ${dashboard.formDialog} ${styles.editor}`}
      aria-labelledby="supplier-editor-title"
      onCancel={event => { if (saving) event.preventDefault(); }}
      onClose={onClose}
    >
      <h2 id="supplier-editor-title">{supplier ? 'Edit Supplier' : 'Add Supplier'}</h2>
      <form className={dashboard.dialogForm} onSubmit={save}>
        <label>Supplier Name<input name="name" defaultValue={supplier?.name ?? ''} autoFocus required disabled={saving} /></label>
        <div className={styles.contactFields}>
          <label>Phone<input name="phone" type="tel" defaultValue={supplier?.phone ?? ''} disabled={saving} /></label>
          <label>Email<input name="email" type="email" defaultValue={supplier?.email ?? ''} disabled={saving} /></label>
        </div>
        <label>
          Default Lead Time (days)
          <input name="leadTimeDays" type="number" min="1" step="any" defaultValue={supplier?.leadTimeDays ?? 3} required disabled={saving} />
        </label>
        <fieldset className={styles.linkedField} disabled={saving}>
          <legend>Linked SKUs</legend>
          <div className={styles.skuPicker}>
            {items.length === 0 && <p>No inventory items available.</p>}
            {items.map(item => (
              <label key={item._id} className={styles.skuOption}>
                <input type="checkbox" checked={selected.has(item._id)} onChange={() => toggleItem(item._id)} />
                <span>
                  <strong>{item.sku}</strong> {item.name}
                  {item.supplier && item.supplier._id !== supplier?._id && (
                    <small>Currently linked to {item.supplier.name}</small>
                  )}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {error && <p className={dashboard.removeError} role="alert">{error}</p>}
        <div className={dashboard.dialogActions}>
          <button type="button" onClick={() => dialog.current.close()} disabled={saving}>Cancel</button>
          <button type="submit" className={dashboard.darkButton} disabled={saving}>
            {saving ? 'Saving…' : supplier ? 'Save Changes' : 'Add Supplier'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

function RemoveSupplierDialog({ supplier, onClose, onRemoved }) {
  const dialog = useRef(null);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  async function confirmRemoval() {
    if (removing) return;
    setRemoving(true);
    setError('');
    try {
      await deleteSupplier(supplier._id);
    } catch (error) {
      setError(error.message || 'Could not remove the supplier.');
      setRemoving(false);
      return;
    }
    dialog.current?.close();
    onRemoved();
  }

  return (
    <dialog
      ref={dialog}
      className={`${dashboard.restockDialog} ${dashboard.removeDialog}`}
      aria-labelledby="remove-supplier-title"
      aria-describedby="remove-supplier-details"
      onCancel={event => { if (removing) event.preventDefault(); }}
      onClose={onClose}
    >
      <h2 id="remove-supplier-title">Remove supplier</h2>
      <div id="remove-supplier-details">
        <p className={dashboard.removeItemIdentity}><strong>{supplier.name}</strong></p>
        <p>Linked items will stay in inventory with their supplier unlinked.</p>
      </div>
      {error && <p className={dashboard.removeError} role="alert">{error}</p>}
      <div className={dashboard.dialogActions}>
        <button type="button" onClick={() => dialog.current.close()} autoFocus disabled={removing}>Cancel</button>
        <button type="button" className={dashboard.confirmRemove} onClick={confirmRemoval} disabled={removing}>
          {removing ? 'Removing…' : 'Confirm Remove'}
        </button>
      </div>
    </dialog>
  );
}

export default function Suppliers() {
  const { data, error, refresh } = useApiData(loadDirectory);
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState(null);
  const [removal, setRemoval] = useState(null);
  const query = search.trim().toLowerCase();
  const rows = data?.suppliers.filter(supplier =>
    [supplier.name, supplier.phone, supplier.email].some(field => field?.toLowerCase().includes(query)));
  const linkedSkuCount = data?.suppliers.reduce((total, supplier) => total + supplier.linkedItems.length, 0);
  const summary = data && `${number.format(data.suppliers.length)} active vendors • ${number.format(linkedSkuCount)} linked SKUs`;

  useEffect(() => {
    window.addEventListener(dataUpdatedEvent, refresh);
    return () => window.removeEventListener(dataUpdatedEvent, refresh);
  }, [refresh]);

  function notifyChange() {
    window.dispatchEvent(new CustomEvent(dataUpdatedEvent));
  }

  return (
    <div className={`${dashboard.dashboard} ${dashboard.page}`}>
      <PageHeader id="suppliers-heading" icon="groups" title="Suppliers" subtitle={summary} controlsClassName={styles.headerTools}>
        <PageSearch label="Filter supplier" placeholder="Filter Supplier..." value={search} onChange={setSearch} />
        <button type="button" className={`${headerStyles.button} ${headerStyles.primaryButton}`} aria-haspopup="dialog" disabled={!data} onClick={() => setEditor({})}>
          <Icon name="add" /> Add Supplier
        </button>
      </PageHeader>
      {error && <RequestError message={data ? 'Could not refresh suppliers.' : 'Could not load suppliers.'} onRetry={refresh} />}
      <section className={dashboard.panel} aria-labelledby="suppliers-heading">
        {rows ? (
          <div className={dashboard.tableScroll}>
            <table className={`${dashboard.watchlist} ${styles.table}`} aria-labelledby="suppliers-heading">
              <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
              <tbody>
                {rows.map(supplier => (
                  <tr key={supplier._id}>
                    <th scope="row">{supplier.name}</th>
                    <td>
                      {supplier.phone && <span>{supplier.phone}</span>}
                      {supplier.email && <span>{supplier.email}</span>}
                      {!supplier.phone && !supplier.email && '—'}
                    </td>
                    <td className={styles.leadTime}>{number.format(supplier.leadTimeDays)} {supplier.leadTimeDays === 1 ? 'day' : 'days'}</td>
                    <td>
                      {supplier.linkedItems.length ? (
                        <ul className={styles.skuBadges} aria-label="Linked SKUs">
                          {supplier.linkedItems.map(item => <li key={item._id}><strong>{item.sku}</strong> {item.name}</li>)}
                        </ul>
                      ) : 'None'}
                    </td>
                    <td>
                      <div className={styles.actions}>
                        <button type="button" className={dashboard.rowAction} aria-label={`Edit ${supplier.name}`} aria-haspopup="dialog" onClick={() => setEditor({ supplier })}>Edit</button>
                        <button type="button" className={dashboard.removeAction} aria-label={`Remove ${supplier.name}`} aria-haspopup="dialog" onClick={() => setRemoval(supplier)}>Remove</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td className={dashboard.noRows} colSpan={columns.length}>{query ? 'No suppliers match your search.' : 'No suppliers yet. Add a supplier to link it to inventory.'}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        ) : !error && <p className={dashboard.panelFooter} role="status">Loading suppliers…</p>}
      </section>
      {editor && <SupplierForm supplier={editor.supplier} items={data.items} onClose={() => setEditor(null)} onSaved={notifyChange} />}
      {removal && <RemoveSupplierDialog supplier={removal} onClose={() => setRemoval(null)} onRemoved={notifyChange} />}
    </div>
  );
}
