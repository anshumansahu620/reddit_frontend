const ACCESS_KEY = 'threadit_access_token';
const REFRESH_KEY = 'threadit_refresh_token';
const DEFAULT_PROD_API = import.meta.env.PROD ? 'https://reddit-clone-new.onrender.com' : '';
export const API_BASE = (import.meta.env.VITE_API_URL || DEFAULT_PROD_API).replace(/\/+$/, '');

export function apiUrl(path) {
  if (!path) return API_BASE;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export function getTokens() {
  return {
    access: localStorage.getItem(ACCESS_KEY),
    refresh: localStorage.getItem(REFRESH_KEY),
  };
}

export function setTokens({ access, refresh }) {
  if (access) localStorage.setItem(ACCESS_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export function extractErrorMessage(payload, fallback = 'Request failed') {
  if (!payload) return fallback;
  if (typeof payload === 'string') return payload;
  if (payload.error) {
    return Array.isArray(payload.error) ? payload.error.join(', ') : String(payload.error);
  }
  if (payload.detail) return String(payload.detail);
  if (typeof payload === 'object') {
    const entries = Object.entries(payload).map(([k, v]) => {
      const msg = Array.isArray(v) ? v.join(', ') : String(v);
      return k === 'non_field_errors' ? msg : `${k}: ${msg}`;
    });
    if (entries.length > 0) return entries.join(' • ');
  }
  return fallback;
}

let refreshPromise = null;

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;
  const { refresh } = getTokens();
  if (!refresh) return null;

  refreshPromise = (async () => {
    try {
      const res = await fetch(apiUrl('/core/api/token/refresh/'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      });
      if (!res.ok) {
        clearTokens();
        return null;
      }
      const data = await res.json();
      if (data.access) {
        setTokens({ access: data.access });
        return data.access;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiRequest(path, { method = 'GET', body, auth = true, isFormData = false } = {}) {
  const headers = { Accept: 'application/json' };
  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const { access } = getTokens();
    if (access) {
      headers['Authorization'] = `Bearer ${access}`;
    }
  }

  const doFetch = async (hdrs) => {
    return fetch(apiUrl(path), {
      method,
      headers: hdrs,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    });
  };

  let res = await doFetch(headers);

  if (res.status === 401 && auth) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      headers['Authorization'] = `Bearer ${newAccess}`;
      res = await doFetch(headers);
    }
  }

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { detail: text };
    }
  }

  if (!res.ok) {
    const err = new Error(extractErrorMessage(data, `HTTP ${res.status}`));
    err.status = res.status;
    err.payload = data;
    throw err;
  }

  return data;
}
