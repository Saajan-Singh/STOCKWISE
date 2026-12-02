const defaultApiUrl = 'https://stockwise-133m.onrender.com';
const apiUrl = (import.meta.env.VITE_API_URL?.trim() || window.API_BASE_URL || defaultApiUrl).replace(/\/+$/, '');

async function request(path, { method = 'GET', signal, body } = {}) {
  const token = localStorage.getItem('token');
  const response = await fetch(`${apiUrl}${path}`, {
    method,
    signal,
    body: JSON.stringify(body),
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (response.status === 401 && localStorage.getItem('token') === token) {
    for (const key of ['token', 'loggedInOwnerName', 'loggedInEmail', 'loggedInBusinessName', 'inventory_items', 'sales_log']) {
      localStorage.removeItem(key);
    }
    window.location.replace('/login/');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.message || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  if (data === null) throw new Error('The API returned an invalid response');
  return data;
}

export function getDashboardSummary(range = '7d', options) {
  const now = new Date();
  const year = String(now.getFullYear()).padStart(4, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const localToday = `${year}-${month}-${day}`;
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  const query = new URLSearchParams({ range, today: localToday, timeZone });
  return request(`/api/dashboard/summary?${query}`, options);
}

export function markShipmentReceived(shipmentId) {
  return request(`/api/shipments/${encodeURIComponent(shipmentId)}/receive`, { method: 'PATCH' });
}

export function markShipmentNotReceived(shipmentId) {
  return request(`/api/shipments/${encodeURIComponent(shipmentId)}/not-received`, { method: 'PATCH' });
}

export function createShipment({ item, quantity, expectedDate, supplierName }) {
  return request('/api/shipments', {
    method: 'POST',
    body: { item, quantity, expectedDate, supplierName },
  });
}

export const getItems = options => request('/api/items', options);
export const deleteItem = itemId => request(`/api/items/${encodeURIComponent(itemId)}`, { method: 'DELETE' });
export const getShipments = options => request('/api/shipments', options);
export const getSales = options => request('/api/sales', options);
export const getSuppliers = options => request('/api/suppliers', options);
export const createSupplier = body => request('/api/suppliers', { method: 'POST', body });
export const updateSupplier = (id, body) => request(`/api/suppliers/${encodeURIComponent(id)}`, { method: 'PUT', body });
export const deleteSupplier = id => request(`/api/suppliers/${encodeURIComponent(id)}`, { method: 'DELETE' });
