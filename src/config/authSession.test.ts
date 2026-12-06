import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildGoogleLoginUrl,
  buildGoogleLoginUrlForPath,
  clearAuthCookies,
  fetchCheckoutIdentity,
  logoutSession,
  readAuthToken,
  resolveClearCookieSpecs,
} from './authSession';
import { resolveBrandHomeUrl, resolveProductUrl } from './urls';

test('readAuthToken enforces strict cookie isolation per environment', () => {
  assert.equal(readAuthToken('www.stg.mobilyaplan.app', 'token=legacy; mp_prod_token=prod; mp_stg_token=stg-123'), 'stg-123');
  assert.equal(readAuthToken('stg.mobilyaplan.app', 'token=legacy; mp_prod_token=prod'), null);
  assert.equal(readAuthToken('www.stg.furnituredraw.com', 'mp_stg_token=stg-fd; token=legacy'), 'stg-fd');

  assert.equal(readAuthToken('mobilyaplan.app', 'mp_stg_token=stg; mp_prod_token=prod-123; token=legacy'), 'prod-123');
  assert.equal(readAuthToken('mobilyaplan.app', 'token=legacy-prod'), 'legacy-prod');
  assert.equal(readAuthToken('prod.mobilyaplan.app', 'mp_stg_token=stg; mp_admin_token=adm'), null);

  assert.equal(readAuthToken('localhost', 'mp_prod_token=prod; token=local-jwt'), 'local-jwt');
  assert.equal(readAuthToken('127.0.0.1:4321', 'token=local%20jwt'), 'local jwt');
  assert.equal(readAuthToken('localhost', 'token=   '), null);
});

test('buildGoogleLoginUrl strips auth_error/email and sets launch=1 when plan is selected', () => {
  assert.equal(
    buildGoogleLoginUrl('?plan=premium&cycle=monthly&email=attacker@evil.com&auth_error=1'),
    '/webapi/oauth2/authorization/google?returnTo=%2Fcheckout%3Fplan%3Dpremium%26cycle%3Dmonthly%26launch%3D1',
  );
  assert.equal(
    buildGoogleLoginUrl('?plan=standart&cycle=annual'),
    '/webapi/oauth2/authorization/google?returnTo=%2Fcheckout%3Fplan%3Dstandart%26cycle%3Dannual%26launch%3D1',
  );
  assert.equal(
    buildGoogleLoginUrl('?auth_error=1'),
    '/webapi/oauth2/authorization/google?returnTo=%2Fcheckout',
  );
  assert.equal(
    buildGoogleLoginUrl(''),
    '/webapi/oauth2/authorization/google?returnTo=%2Fcheckout',
  );
});

test('fetchCheckoutIdentity handles authenticated, unauthenticated, and error responses', async () => {
  const seenCalls: Array<{ url: string; init?: RequestInit }> = [];
  const okResult = await fetchCheckoutIdentity({
    hostname: 'mobilyaplan.app',
    cookieString: 'mp_prod_token=jwt-abc',
    fetchImpl: (async (url: string | URL | Request, init?: RequestInit) => {
      seenCalls.push({ url: String(url), init });
      return new Response(
        JSON.stringify({
          email: ' user@gmail.com ',
          edition: 'TRIAL',
          firstname: ' Yusuf ',
          lastname: ' Sargin ',
          gsm: '5551112233',
          paymentStatus: 'NOT_PAID',
          isTrial: true,
          expiresAt: '2026-12-09T00:00:00',
          paddleStatus: null,
          nextBilledAt: null,
          scheduledChangeAction: null,
          scheduledChangeEffectiveAt: null,
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }) as typeof fetch,
  });

  assert.deepEqual(okResult, {
    status: 'authenticated',
    email: 'user@gmail.com',
    edition: 'TRIAL',
    firstname: 'Yusuf',
    lastname: 'Sargin',
    gsm: '5551112233',
    paymentStatus: 'NOT_PAID',
    isTrial: true,
    expiresAt: '2026-12-09T00:00:00',
    paddleStatus: null,
    nextBilledAt: null,
    scheduledChangeAction: null,
    scheduledChangeEffectiveAt: null,
  });
  assert.equal(seenCalls[0]?.url, '/webapi/user/checkout-identity');
  assert.equal(seenCalls[0]?.init?.credentials, 'include');
  assert.deepEqual(seenCalls[0]?.init?.headers, {
    Accept: 'application/json',
    Authorization: 'Bearer jwt-abc',
  });

  const unauth401 = await fetchCheckoutIdentity({
    hostname: 'stg.mobilyaplan.app',
    cookieString: 'token=legacy-should-be-ignored',
    fetchImpl: (async (_url: string | URL | Request, init?: RequestInit) => {
      assert.deepEqual(init?.headers, { Accept: 'application/json' });
      return new Response('Unauthorized', { status: 401 });
    }) as typeof fetch,
  });
  assert.deepEqual(unauth401, { status: 'unauthenticated' });

  const unauth403 = await fetchCheckoutIdentity({
    hostname: 'mobilyaplan.app',
    cookieString: '',
    fetchImpl: (async () => new Response('Forbidden', { status: 403 })) as typeof fetch,
  });
  assert.deepEqual(unauth403, { status: 'unauthenticated' });

  const blankEmail = await fetchCheckoutIdentity({
    hostname: 'mobilyaplan.app',
    cookieString: '',
    fetchImpl: (async () =>
      new Response(JSON.stringify({ email: '   ', edition: null }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch,
  });
  assert.deepEqual(blankEmail, { status: 'error' });

  const server500 = await fetchCheckoutIdentity({
    hostname: 'mobilyaplan.app',
    cookieString: '',
    fetchImpl: (async () => new Response('Server error', { status: 500 })) as typeof fetch,
  });
  assert.deepEqual(server500, { status: 'error' });

  const networkFail = await fetchCheckoutIdentity({
    hostname: 'mobilyaplan.app',
    cookieString: '',
    fetchImpl: (async () => {
      throw new Error('network down');
    }) as typeof fetch,
  });
  assert.deepEqual(networkFail, { status: 'error' });
});

test('buildGoogleLoginUrlForPath accepts safe relative paths and rejects unsafe redirects', () => {
  assert.equal(
    buildGoogleLoginUrlForPath('/profile'),
    '/webapi/oauth2/authorization/google?returnTo=%2Fprofile',
  );
  assert.equal(
    buildGoogleLoginUrlForPath('/en/profile?tab=sub'),
    '/webapi/oauth2/authorization/google?returnTo=%2Fen%2Fprofile%3Ftab%3Dsub',
  );
  assert.equal(
    buildGoogleLoginUrlForPath('https://evil.com'),
    '/webapi/oauth2/authorization/google?returnTo=%2F',
  );
  assert.equal(
    buildGoogleLoginUrlForPath('//evil.com'),
    '/webapi/oauth2/authorization/google?returnTo=%2F',
  );
});

test('resolveClearCookieSpecs and logoutSession clear named + legacy cookies even on failure', async () => {
  assert.deepEqual(resolveClearCookieSpecs('www.stg.mobilyaplan.app'), [
    { name: 'mp_stg_token', domain: undefined, secure: true },
    { name: 'token', domain: undefined, secure: true },
    { name: 'mp_stg_token', domain: 'www.stg.mobilyaplan.app', secure: true },
    { name: 'token', domain: 'www.stg.mobilyaplan.app', secure: true },
    { name: 'mp_stg_token', domain: 'stg.mobilyaplan.app', secure: true },
    { name: 'token', domain: 'stg.mobilyaplan.app', secure: true },
    { name: 'mp_stg_token', domain: 'mobilyaplan.app', secure: true },
    { name: 'token', domain: 'mobilyaplan.app', secure: true },
  ]);

  const written: string[] = [];
  clearAuthCookies('localhost', (cookie) => written.push(cookie));
  assert.deepEqual(written, [
    'token=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax',
  ]);

  const logoutCookies: string[] = [];
  const calls: Array<{ url: string; method?: string; auth?: string }> = [];
  await logoutSession({
    hostname: 'www.stg.mobilyaplan.app',
    cookieString: 'mp_stg_token=stg-jwt',
    setCookie: (cookie) => logoutCookies.push(cookie),
    fetchImpl: (async (url: string | URL | Request, init?: RequestInit) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      calls.push({ url: String(url), method: init?.method, auth: headers.Authorization });
      throw new Error('network error');
    }) as typeof fetch,
  });

  assert.deepEqual(calls, [
    { url: '/webapi/logout', method: 'POST', auth: 'Bearer stg-jwt' },
  ]);
  assert.equal(logoutCookies.length, 8);
  assert.ok(logoutCookies.some((c) => c.startsWith('mp_stg_token=;') && c.includes('Domain=stg.mobilyaplan.app')));
});

test('resolveBrandHomeUrl sends the intro logo to the marketing home, not the product app', () => {
  assert.equal(resolveBrandHomeUrl('tr', 'mobilyaplan.app'), 'https://mobilyaplan.app/');
  assert.equal(resolveBrandHomeUrl('tr', 'www.mobilyaplan.app'), 'https://mobilyaplan.app/');
  assert.equal(resolveBrandHomeUrl('en', 'www.mobilyaplan.app'), 'https://mobilyaplan.app/en');
  assert.equal(resolveBrandHomeUrl('tr', 'www.stg.mobilyaplan.app'), 'https://www.stg.mobilyaplan.app/');
  assert.equal(resolveBrandHomeUrl('en', 'www.stg.mobilyaplan.app'), 'https://www.stg.mobilyaplan.app/en');
});

test('resolveProductUrl routes staging hosts to staging product app', () => {
  assert.equal(resolveProductUrl('tr', 'www.stg.mobilyaplan.app'), 'https://stg.mobilyaplan.app/');
  assert.equal(resolveProductUrl('en', 'www.stg.mobilyaplan.app'), 'https://stg.mobilyaplan.app/');
  assert.equal(resolveProductUrl('en', 'www.stg.furnituredraw.com'), 'https://stg.furnituredraw.com/');
  assert.equal(resolveProductUrl('tr', 'mobilyaplan.app'), 'https://prod.mobilyaplan.app/');
  assert.equal(resolveProductUrl('en', 'mobilyaplan.app'), 'https://apps.furnituredraw.com/');
});
