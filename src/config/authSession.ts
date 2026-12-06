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

function resolveBrandRoot(host: string): string | undefined {
  if (host === 'mobilyaplan.app' || host.endsWith('.mobilyaplan.app')) {
    return 'mobilyaplan.app';
  }
  if (host === 'furnituredraw.com' || host.endsWith('.furnituredraw.com')) {
    return 'furnituredraw.com';
  }
  return undefined;
}

function dedupDomains(domains: Array<string | undefined>): Array<string | undefined> {
  const seen = new Set<string | undefined>();
  const out: Array<string | undefined> = [];
  for (const domain of domains) {
    const clean = domain?.trim() ? domain.trim() : undefined;
    if (!seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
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

export function buildGoogleLoginUrlForPath(returnPath: string): string {
  const trimmed = returnPath.trim();
  const safePath =
    trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')
      ? trimmed
      : '/';
  return `/webapi/oauth2/authorization/google?returnTo=${encodeURIComponent(safePath)}`;
}

export type ClearCookieSpec = {
  name: string;
  domain: string | undefined;
  secure: boolean;
};

export function resolveClearCookieSpecs(hostname: string): ClearCookieSpec[] {
  const host = normalizeHostname(hostname);
  if (!host || LOCAL_HOSTS.has(host)) {
    return [{ name: 'token', domain: undefined, secure: false }];
  }

  const brand = resolveBrandRoot(host);
  let activeName = 'token';
  let domains: Array<string | undefined>;

  if (host.startsWith('admin.')) {
    activeName = 'mp_admin_token';
    domains = dedupDomains([undefined, host, brand]);
  } else if (STAGING_USER_HOSTS.has(host) && brand) {
    activeName = 'mp_stg_token';
    domains = dedupDomains([undefined, host, `stg.${brand}`, brand]);
  } else if (PROD_USER_HOSTS.has(host) && brand) {
    activeName = 'mp_prod_token';
    domains = dedupDomains([undefined, host, brand]);
  } else {
    domains = dedupDomains([undefined, host]);
  }

  const specs: ClearCookieSpec[] = [];
  for (const domain of domains) {
    specs.push({ name: activeName, domain, secure: true });
    if (activeName !== 'token') {
      specs.push({ name: 'token', domain, secure: true });
    }
  }
  return specs;
}

export function clearAuthCookies(
  hostname?: string,
  setCookie?: (cookie: string) => void,
): void {
  const host = hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  const write =
    setCookie ??
    ((cookie: string) => {
      if (typeof document !== 'undefined') {
        document.cookie = cookie;
      }
    });

  for (const spec of resolveClearCookieSpecs(host)) {
    const parts = [
      `${spec.name}=`,
      'Path=/',
      'Max-Age=0',
      'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
      'SameSite=Lax',
    ];
    if (spec.domain) {
      parts.splice(1, 0, `Domain=${spec.domain}`);
    }
    if (spec.secure) {
      parts.push('Secure');
    }
    write(parts.join('; '));
  }
}

export type AuthenticatedIdentity = {
  email: string;
  edition: string | null;
  firstname: string | null;
  lastname: string | null;
  gsm: string | null;
  paymentStatus: string | null;
  isTrial: boolean | null;
  expiresAt: string | null;
  paddleStatus: string | null;
  nextBilledAt: string | null;
  scheduledChangeAction: string | null;
  scheduledChangeEffectiveAt: string | null;
};

export type CheckoutIdentityResult =
  | ({ status: 'authenticated' } & AuthenticatedIdentity)
  | { status: 'unauthenticated' }
  | { status: 'error' };

function readOptionalString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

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

    const payload = (await response.json()) as Record<string, unknown>;
    const email = readOptionalString(payload?.email);
    if (!email) {
      return { status: 'error' };
    }

    return {
      status: 'authenticated',
      email,
      edition: readOptionalString(payload?.edition),
      firstname: readOptionalString(payload?.firstname),
      lastname: readOptionalString(payload?.lastname),
      gsm: readOptionalString(payload?.gsm),
      paymentStatus: readOptionalString(payload?.paymentStatus),
      isTrial: typeof payload?.isTrial === 'boolean' ? payload.isTrial : null,
      expiresAt: readOptionalString(payload?.expiresAt),
      paddleStatus: readOptionalString(payload?.paddleStatus),
      nextBilledAt: readOptionalString(payload?.nextBilledAt),
      scheduledChangeAction: readOptionalString(payload?.scheduledChangeAction),
      scheduledChangeEffectiveAt: readOptionalString(payload?.scheduledChangeEffectiveAt),
    };
  } catch {
    return { status: 'error' };
  }
}

export async function logoutSession(opts?: {
  fetchImpl?: typeof fetch;
  hostname?: string;
  cookieString?: string;
  setCookie?: (cookie: string) => void;
}): Promise<void> {
  const fetchImpl = opts?.fetchImpl ?? fetch;
  const hostname = opts?.hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  const cookieString = opts?.cookieString ?? (typeof document !== 'undefined' ? document.cookie : '');

  const headers: Record<string, string> = {};
  const token = readAuthToken(hostname, cookieString);
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    await fetchImpl('/webapi/logout', {
      method: 'POST',
      credentials: 'include',
      headers,
    });
  } catch {
    // Client-side cookies still clear even if network/backend logout fails.
  } finally {
    clearAuthCookies(hostname, opts?.setCookie);
  }
}
