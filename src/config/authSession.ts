const STAGING_USER_HOSTS = new Set([
  'stg.mobilyaplan.app',
  'www.stg.mobilyaplan.app',
  'stg.furnituredraw.com',
  'www.stg.furnituredraw.com',
]);

const PROD_USER_HOSTS = new Set([
  'mobilyaplan.app',
  'www.mobilyaplan.app',
  'prod.mobilyaplan.app',
  'furnituredraw.com',
  'www.furnituredraw.com',
  'prod.furnituredraw.com',
  'apps.furnituredraw.com',
]);

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

function normalizeHostname(hostname: string): string {
  return hostname.trim().toLowerCase().split(':')[0] ?? '';
}

function parseCookies(cookieString: string): Map<string, string> {
  const cookies = new Map<string, string>();
  if (!cookieString) return cookies;

  for (const part of cookieString.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const name = trimmed.slice(0, eqIndex).trim();
    const rawValue = trimmed.slice(eqIndex + 1).trim();
    let decoded = rawValue;
    try {
      decoded = decodeURIComponent(rawValue);
    } catch {
      decoded = rawValue;
    }
    const cleanValue = decoded.trim();
    if (name && cleanValue) {
      cookies.set(name, cleanValue);
    }
  }

  return cookies;
}

export function readAuthToken(hostname: string, cookieString: string): string | null {
  const host = normalizeHostname(hostname);
  if (!host) return null;

  const cookies = parseCookies(cookieString);

  if (STAGING_USER_HOSTS.has(host)) {
    return cookies.get('mp_stg_token') ?? null;
  }

  if (PROD_USER_HOSTS.has(host)) {
    return cookies.get('mp_prod_token') ?? cookies.get('token') ?? null;
  }

  if (LOCAL_HOSTS.has(host)) {
    return cookies.get('token') ?? null;
  }

  return null;
}

export function buildGoogleLoginUrl(currentSearch: string): string {
  const params = new URLSearchParams(
    currentSearch.startsWith('?') ? currentSearch.slice(1) : currentSearch,
  );
  params.delete('auth_error');
  params.delete('email');

  const plan = params.get('plan')?.trim().toLowerCase() ?? '';
  if (plan === 'standart' || plan === 'premium') {
    params.set('launch', '1');
  }

  const query = params.toString();
  const returnTo = query ? `/checkout?${query}` : '/checkout';
  return `/webapi/oauth2/authorization/google?returnTo=${encodeURIComponent(returnTo)}`;
}

export type CheckoutIdentityResult =
  | { status: 'authenticated'; email: string; edition: string | null }
  | { status: 'unauthenticated' }
  | { status: 'error' };

export async function fetchCheckoutIdentity(opts?: {
  fetchImpl?: typeof fetch;
  hostname?: string;
  cookieString?: string;
}): Promise<CheckoutIdentityResult> {
  const fetchImpl = opts?.fetchImpl ?? fetch;
  const hostname = opts?.hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  const cookieString = opts?.cookieString ?? (typeof document !== 'undefined' ? document.cookie : '');

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  const token = readAuthToken(hostname, cookieString);
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetchImpl('/webapi/user/checkout-identity', {
      method: 'GET',
      credentials: 'include',
      headers,
    });

    if (response.status === 401 || response.status === 403) {
      return { status: 'unauthenticated' };
    }

    if (!response.ok) {
      return { status: 'error' };
    }

    const payload = (await response.json()) as { email?: unknown; edition?: unknown };
    const email = typeof payload?.email === 'string' ? payload.email.trim() : '';
    if (!email) {
      return { status: 'error' };
    }

    const edition =
      typeof payload?.edition === 'string' && payload.edition.trim()
        ? payload.edition.trim()
        : null;

    return { status: 'authenticated', email, edition };
  } catch {
    return { status: 'error' };
  }
}
