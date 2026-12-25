function getTokenKey(): string {
  if (typeof window === 'undefined') return 'enomo_fx_token';
  const p = window.location.pathname.toLowerCase();
  if (p.startsWith('/admin')) return 'enomo_fx_admin_token';
  if (p.startsWith('/manager')) return 'enomo_fx_manager_token';
  return 'enomo_fx_token';
}

export function getStoredToken(): string | null {
  return localStorage.getItem(getTokenKey());
}

export function setStoredToken(token: string | null) {
  const key = getTokenKey();
  if (token) localStorage.setItem(key, token);
  else localStorage.removeItem(key);
}

const IDEMPOTENT_POST_PATHS = new Set(['/api/orders', '/api/wallet/deposit', '/api/wallet/withdraw']);

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const method = (options.method || 'GET').toUpperCase();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (
    method === 'POST' &&
    IDEMPOTENT_POST_PATHS.has(path) &&
    !headers['x-idempotency-key'] &&
    !headers['X-Idempotency-Key']
  ) {
    headers['x-idempotency-key'] = createIdempotencyKey();
  }

  let res = await fetch(path, { ...options, headers });
  if (res.status === 502 || res.status === 503 || res.status === 504) {
    await new Promise((r) => setTimeout(r, 2500));
    res = await fetch(path, { ...options, headers });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 502 || res.status === 503 || res.status === 504) {
      throw new Error('Server is restarting or waking up. Please wait 10 seconds and try again.');
    }
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}
