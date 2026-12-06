import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildGoogleLoginUrl, fetchCheckoutIdentity, readAuthToken } from './authSession';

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
      return new Response(JSON.stringify({ email: ' user@gmail.com ', edition: 'TRIAL' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch,
  });

  assert.deepEqual(okResult, {
    status: 'authenticated',
    email: 'user@gmail.com',
    edition: 'TRIAL',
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
