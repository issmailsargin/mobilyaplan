import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findPrice, formatTry, PADDLE_CATALOG, readCheckoutQuery, resolveCatalog } from './paddleCatalog';

test('catalog has the four supplied prices', () => {
  assert.deepEqual(
    PADDLE_CATALOG.map((price) => [price.plan, price.cycle, price.productId, price.priceId, price.amount, price.name]),
    [
      ['standart', 'monthly', 'pro_01m92yc318hartbd9tg90zdfmb', 'pri_01m92yc3bfbdrnfeeagzdfp5mf', 600, 'Standart'],
      ['standart', 'annual', 'pro_01m92yc318hartbd9tg90zdfmb', 'pri_01m92yc3y1zg5396686av7a0jt', 5000, 'Standart'],
      ['premium', 'monthly', 'pro_01m92yc49f44ncj3bvwbx7vnsr', 'pri_01m92yc4kdg6cr5x98z8wc6sm3', 2000, 'CNC Post'],
      ['premium', 'annual', 'pro_01m92yc49f44ncj3bvwbx7vnsr', 'pri_01m92yc4yg300982gkdpe1gs22', 20000, 'CNC Post'],
    ],
  );
  assert.equal(PADDLE_CATALOG.length, 4);
});

test('findPrice returns the premium annual price', () => {
  const price = findPrice('premium', 'annual');
  assert.equal(price.priceId, 'pri_01m92yc4yg300982gkdpe1gs22');
  assert.equal(price.amount, 20000);
});

test('formatTry uses tr-TR lira formatting', () => {
  assert.equal(formatTry(600), '₺600,00');
  assert.equal(formatTry(2000), '₺2.000,00');
  assert.equal(formatTry(5000), '₺5.000,00');
  assert.equal(formatTry(20000), '₺20.000,00');
});

test('resolveCatalog uses sandbox defaults and fails closed in production if live price IDs are missing', () => {
  const sandbox = resolveCatalog('sandbox');
  assert.equal(sandbox.ok, true);
  if (sandbox.ok) {
    assert.deepEqual(sandbox.catalog, PADDLE_CATALOG);
  }

  assert.deepEqual(resolveCatalog('production', {}), { ok: false });
  assert.deepEqual(
    resolveCatalog('production', {
      standardMonthly: 'pri_live_sm',
      standardAnnual: 'pri_live_sa',
      premiumMonthly: 'pri_live_pm',
      premiumAnnual: '   ',
    }),
    { ok: false },
  );

  const live = resolveCatalog('production', {
    standardMonthly: ' pri_live_sm ',
    standardAnnual: 'pri_live_sa',
    premiumMonthly: 'pri_live_pm',
    premiumAnnual: 'pri_live_pa',
  });
  assert.equal(live.ok, true);
  if (live.ok) {
    assert.equal(findPrice('standart', 'monthly', live.catalog).priceId, 'pri_live_sm');
    assert.equal(findPrice('standart', 'annual', live.catalog).priceId, 'pri_live_sa');
    assert.equal(findPrice('premium', 'monthly', live.catalog).priceId, 'pri_live_pm');
    assert.equal(findPrice('premium', 'annual', live.catalog).priceId, 'pri_live_pa');
  }
});

test('readCheckoutQuery accepts case and a leading question mark', () => {
  assert.deepEqual(readCheckoutQuery('?plan=PREMIUM&cycle=MONTHLY'), {
    transactionId: null,
    plan: 'premium',
    cycle: 'monthly',
    launch: false,
    email: null,
    authError: false,
  });
  assert.deepEqual(readCheckoutQuery('?plan=standart&cycle=annual&launch=1'), {
    transactionId: null,
    plan: 'standart',
    cycle: 'annual',
    launch: true,
    email: null,
    authError: false,
  });
  assert.deepEqual(readCheckoutQuery('?email=%20buyer%40example.com%20&plan=premium&auth_error=1'), {
    transactionId: null,
    plan: 'premium',
    cycle: 'annual',
    launch: false,
    email: 'buyer@example.com',
    authError: true,
  });
  assert.equal(readCheckoutQuery('auth_error=true').authError, true);
  assert.equal(readCheckoutQuery('email=not-an-email').email, null);
  assert.equal(readCheckoutQuery('email=').email, null);
  assert.equal(readCheckoutQuery('launch=true').launch, true);
  assert.equal(readCheckoutQuery('launch=yes').launch, false);
});

test('missing or unknown plan selects nothing and unknown cycle is annual', () => {
  assert.deepEqual(readCheckoutQuery(''), {
    transactionId: null,
    plan: null,
    cycle: 'annual',
    launch: false,
    email: null,
    authError: false,
  });
  assert.deepEqual(readCheckoutQuery('plan=nope&cycle=weekly'), {
    transactionId: null,
    plan: null,
    cycle: 'annual',
    launch: false,
    email: null,
    authError: false,
  });
  assert.deepEqual(readCheckoutQuery('plan=standart'), {
    transactionId: null,
    plan: 'standart',
    cycle: 'annual',
    launch: false,
    email: null,
    authError: false,
  });
});

test('_ptxn is captured and an empty value is not a transaction', () => {
  assert.equal(readCheckoutQuery('_ptxn=txn_123&plan=standart').transactionId, 'txn_123');
  assert.equal(readCheckoutQuery('_ptxn=').transactionId, null);
});
