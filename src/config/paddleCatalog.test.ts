import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findPrice, formatTry, PADDLE_CATALOG, readCheckoutQuery } from './paddleCatalog';

test('catalog has the four supplied prices', () => {
  assert.deepEqual(
    PADDLE_CATALOG.map((price) => [price.plan, price.cycle, price.productId, price.priceId, price.amount, price.name]),
    [
      ['standart', 'monthly', 'pro_01m92yc318hartbd9tg90zdfmb', 'pri_01m92yc3bfbdrnfeeagzdfp5mf', 416.67, 'Standart'],
      ['standart', 'annual', 'pro_01m92yc318hartbd9tg90zdfmb', 'pri_01m92yc3y1zg5396686av7a0jt', 5000, 'Standart'],
      ['premium', 'monthly', 'pro_01m92yc49f44ncj3bvwbx7vnsr', 'pri_01m92yc4kdg6cr5x98z8wc6sm3', 1666.67, 'CNC Post'],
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
  assert.equal(formatTry(416.67), '₺416,67');
  assert.equal(formatTry(1666.67), '₺1.666,67');
  assert.equal(formatTry(5000), '₺5.000,00');
  assert.equal(formatTry(20000), '₺20.000,00');
});

test('readCheckoutQuery accepts case and a leading question mark', () => {
  assert.deepEqual(readCheckoutQuery('?plan=PREMIUM&cycle=MONTHLY'), {
    transactionId: null,
    plan: 'premium',
    cycle: 'monthly',
  });
});

test('missing or unknown plan selects nothing and unknown cycle is annual', () => {
  assert.deepEqual(readCheckoutQuery(''), {
    transactionId: null,
    plan: null,
    cycle: 'annual',
  });
  assert.deepEqual(readCheckoutQuery('plan=nope&cycle=weekly'), {
    transactionId: null,
    plan: null,
    cycle: 'annual',
  });
  assert.deepEqual(readCheckoutQuery('plan=standart'), {
    transactionId: null,
    plan: 'standart',
    cycle: 'annual',
  });
});

test('_ptxn is captured and an empty value is not a transaction', () => {
  assert.equal(readCheckoutQuery('_ptxn=txn_123&plan=standart').transactionId, 'txn_123');
  assert.equal(readCheckoutQuery('_ptxn=').transactionId, null);
});
