const sessionFields = {
  token: 'token',
  name: 'loggedInOwnerName',
  email: 'loggedInEmail',
  businessName: 'loggedInBusinessName',
};

export const sessionExpiredEvent = 'stockwise:session-expired';
const tabSessionKey = 'stockwise:tab-session';

function sessionStorageArea() {
  return sessionStorage.getItem(tabSessionKey) ? sessionStorage : localStorage;
}

export function getSessionToken() {
  try {
    return sessionStorageArea().getItem(sessionFields.token);
  } catch {
    return null;
  }
}

export function readSession() {
  try {
    const storage = sessionStorageArea();
    const session = Object.fromEntries(
      Object.entries(sessionFields).map(([field, key]) => [field, storage.getItem(key)]),
    );
    return session.token ? session : null;
  } catch {
    return null;
  }
}

export function saveSession(session, { remember = true } = {}) {
  for (const key of Object.values(sessionFields)) sessionStorage.removeItem(key);
  if (remember) {
    sessionStorage.removeItem(tabSessionKey);
  } else {
    sessionStorage.setItem(tabSessionKey, '1');
    for (const key of Object.values(sessionFields)) localStorage.removeItem(key);
  }
  const storage = sessionStorageArea();
  for (const field of ['name', 'email', 'businessName']) {
    storage.setItem(sessionFields[field], session[field]);
  }
  storage.setItem(sessionFields.token, session.token);
}

export function clearSession() {
  const storage = sessionStorageArea();
  for (const key of Object.values(sessionFields)) storage.removeItem(key);
  for (const key of ['inventory_items', 'sales_log']) localStorage.removeItem(key);
}
