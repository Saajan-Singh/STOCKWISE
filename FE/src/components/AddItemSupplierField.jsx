import { getSuppliers } from '../services/api.js';
import useApiData from '../services/useApiData.js';

const loadSuppliers = signal => getSuppliers({ signal });

export default function AddItemSupplierField() {
  const { data, error, loading } = useApiData(loadSuppliers);

  return (
    <div className="modal-field">
      <label className="modal-field__label" htmlFor="item-supplier">Supplier</label>
      <select className="modal-field__select" id="item-supplier" name="item-supplier" defaultValue="" aria-busy={loading}>
        <option value="">No supplier</option>
        {data?.map(supplier => <option key={supplier._id} value={supplier._id}>{supplier.name}</option>)}
      </select>
      {error && <p className="modal-error" role="status">Could not load suppliers. Reopen this form to retry.</p>}
    </div>
  );
}
