import { localDateKey } from './localDate.js';
import { clearSession, getSessionToken, sessionExpiredEvent } from './session.js';

const defaultApiUrl = 'https://stockwise-133m.onrender.com';
const apiUrl = (import.meta.env?.VITE_API_URL?.trim() || defaultApiUrl).replace(/\/+$/, '');
export const dataUpdatedEvent = 'stockwise:data-updated';

async function request(path, { method = 'GET', signal, body, authenticated = true, fallbackMessage } = {}) {
  const token = authenticated ? getSessionToken() : null;
  const response = await fetch(`${apiUrl}${path}`, {
    method,
    signal,
    body: JSON.stringify(body),
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (response.status === 401 && authenticated && getSessionToken() === token) {
    clearSession();
    window.dispatchEvent(new Event(sessionExpiredEvent));
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.message || fallbackMessage || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  if (data === null) throw new Error('The API returned an invalid response');
  if (authenticated && method !== 'GET' && token && getSessionToken() === token) {
    window.dispatchEvent(new Event(dataUpdatedEvent));
  }
  return data;
}

export function login(body, signal) {
  return request('/api/auth/login', { method: 'POST', body, signal, authenticated: false, fallbackMessage: 'Login failed' });
}

export function register(body, signal) {
  return request('/api/auth/register', { method: 'POST', body, signal, authenticated: false, fallbackMessage: 'Registration failed' });
}

export function getDashboardSummary(range = '7d', { today = localDateKey(new Date()), signal } = {}) {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  const query = new URLSearchParams({ range, today, timeZone });
  return request(`/api/dashboard/summary?${query}`, { signal });
}

export function markShipmentReceived(shipmentId) {
  return request(`/api/shipments/${encodeURIComponent(shipmentId)}/receive`, { method: 'PATCH' });
}

export function markShipmentNotReceived(shipmentId) {
  return request(`/api/shipments/${encodeURIComponent(shipmentId)}/not-received`, { method: 'PATCH' });
}

export function createShipment({ item, quantity, expectedDate, supplier }) {
  return request('/api/shipments', {
    method: 'POST',
    body: { item, quantity, expectedDate, supplier },
  });
}

export const getItems = options => request('/api/items', options);
export const createItem = body => request('/api/items', { method: 'POST', body });
export const deleteItem = itemId => request(`/api/items/${encodeURIComponent(itemId)}`, { method: 'DELETE' });
export const getShipments = options => request('/api/shipments', options);
export const getSales = options => request('/api/sales', options);
export const createSale = body => request('/api/sales', {
  method: 'POST',
  body: { ...body, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone },
});
export const getSuppliers = options => request('/api/suppliers', options);
export const createSupplier = body => request('/api/suppliers', { method: 'POST', body });
export const updateSupplier = (id, body) => request(`/api/suppliers/${encodeURIComponent(id)}`, { method: 'PUT', body });
export const deleteSupplier = id => request(`/api/suppliers/${encodeURIComponent(id)}`, { method: 'DELETE' });
