const defaultApiUrl = 'https://stockwise-133m.onrender.com';
const apiUrl = (import.meta.env.VITE_API_URL?.trim() || window.API_BASE_URL || defaultApiUrl).replace(/\/+$/, '');

async function request(path, { method = 'GET', signal } = {}) {
  const token = localStorage.getItem('token');
  const response = await fetch(`${apiUrl}${path}`, {
    method,
    signal,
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
  return request(`/api/dashboard/summary?${new URLSearchParams({ range })}`, options);
}

export function receiveShipment(shipmentId) {
  return request(`/api/shipments/${encodeURIComponent(shipmentId)}/receive`, { method: 'PATCH' });
}

export const getItems = options => request('/api/items', options);
export const deleteItem = itemId => request(`/api/items/${encodeURIComponent(itemId)}`, { method: 'DELETE' });
export const getShipments = options => request('/api/shipments', options);
export const getSales = options => request('/api/sales', options);
