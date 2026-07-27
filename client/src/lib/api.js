/**
 * API client for the offline app's sync channel.
 *
 * The base URL and secret key are user-configurable (Settings) so the same
 * app can sync to either the local dev mock (`/api`) or a production
 * WordPress site (`https://school.example.com/wp-json/egs/v1`). The
 * WordPress plugin and the dev mock expose the same REST contract.
 */

function defaultBase() {
  return '/api';
}

function defaultKey() {
  // In development we default to the local mock's key so sync works out of
  // the box. Production builds start unconfigured (local-only) until the
  // admin enters their WordPress site + key in Settings.
  return import.meta.env.DEV ? 'egs-local-dev-key' : '';
}

export function getServerConfig() {
  const url = localStorage.getItem('egs_server_url');
  const key = localStorage.getItem('egs_site_key');
  return {
    url: url || defaultBase(),
    key: key !== null ? key : defaultKey(),
    configured: !!url || import.meta.env.DEV,
    saved: !!url,
  };
}

export function saveServerConfig({ url, key }) {
  if (url !== undefined) {
    if (url && url.trim()) localStorage.setItem('egs_server_url', url.trim());
    else localStorage.removeItem('egs_server_url');
  }
  if (key !== undefined) {
    if (key) localStorage.setItem('egs_site_key', key);
    else localStorage.removeItem('egs_site_key');
  }
}

export function isServerConfigured() {
  return getServerConfig().configured;
}

async function request(path, { method = 'GET', body } = {}) {
  const { url, key } = getServerConfig();
  const headers = { 'Content-Type': 'application/json' };
  if (key) headers['X-EGS-Key'] = key;

  let res;
  try {
    res = await fetch(`${url}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    const err = new Error('Network error — changes are saved locally and will sync automatically.');
    err.offline = true;
    throw err;
  }

  if (res.status === 401) {
    const err = new Error('Unauthorized — check your site key in Settings.');
    err.unauthorized = true;
    throw err;
  }

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  status: () => request('/sync/status'),
  pushSync: (changes) => request('/sync', { method: 'POST', body: { changes } }),
  pull: (since = 0) => request(`/sync/pull?since=${since}`),
};
