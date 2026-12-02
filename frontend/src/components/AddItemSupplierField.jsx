import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getSuppliers } from '../services/api.js';
import useApiData, { dataUpdatedEvent } from '../services/useApiData.js';

const loadSuppliers = signal => getSuppliers({ signal });

export default function AddItemSupplierField() {
  const mount = document.getElementById('add-item-supplier-field');
  const modal = mount.closest('.modal-backdrop');
  const [opened, setOpened] = useState(() => modal.classList.contains('is-open'));
  const { data, error, loading, refresh } = useApiData(loadSuppliers, opened);

  useEffect(() => {
    function loadOptions() {
      setOpened(true);
      refresh();
    }
    function refreshOpenForm() {
      if (modal.classList.contains('is-open')) loadOptions();
    }
    window.addEventListener('stockwise:add-item-opened', loadOptions);
    window.addEventListener(dataUpdatedEvent, refreshOpenForm);
    return () => {
      window.removeEventListener('stockwise:add-item-opened', loadOptions);
      window.removeEventListener(dataUpdatedEvent, refreshOpenForm);
    };
  }, [modal, refresh]);

  return createPortal(
    <>
      <label className="modal-field__label" htmlFor="item-supplier">Supplier</label>
      <select className="modal-field__select" id="item-supplier" name="item-supplier" defaultValue="" aria-busy={loading}>
        <option value="">No supplier</option>
        {data?.map(supplier => <option key={supplier._id} value={supplier._id}>{supplier.name}</option>)}
      </select>
      {error && <p className="modal-error" role="status">Could not load suppliers. Reopen this form to retry.</p>}
    </>,
    mount,
  );
}
