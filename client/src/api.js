const TOKEN_KEY = 'watcher_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return data;
}

export const authApi = {
  register: (payload) =>
    request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/api/auth/me'),
};

export const itemsApi = {
  list: () => request('/api/items'),
  create: (payload) =>
    request('/api/items', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    request(`/api/items/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  remove: (id) =>
    request(`/api/items/${id}`, { method: 'DELETE' }),
};

export const sectionsApi = {
  list: () => request('/api/sections'),
  create: (payload) =>
    request('/api/sections', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    request(`/api/sections/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  remove: (id) =>
    request(`/api/sections/${id}`, { method: 'DELETE' }),
};
