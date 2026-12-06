import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyCheckoutEvent,
  CHECKOUT_FAILED,
  checkoutOpenArgs,
  createPaddleLoader,
  isCheckoutOpener,
  paddleInitOptions,
  readPaddlePublicEnv,
} from './paddleClient';

test('readPaddlePublicEnv rejects a missing token or a bad environment', () => {
  assert.deepEqual(readPaddlePublicEnv({}), { ok: false });
  assert.deepEqual(readPaddlePublicEnv({ token: '   ', environment: 'sandbox' }), { ok: false });
  assert.deepEqual(readPaddlePublicEnv({ token: 'test_token', environment: 'live' }), { ok: false });
  assert.deepEqual(readPaddlePublicEnv({ token: 'test_token' }), { ok: false });
});

test('readPaddlePublicEnv accepts sandbox and production and trims both fields', () => {
  assert.deepEqual(readPaddlePublicEnv({ token: ' test_token ', environment: ' sandbox ' }), {
    ok: true,
    token: 'test_token',
    environment: 'sandbox',
  });
  assert.deepEqual(readPaddlePublicEnv({ token: 'live_token', environment: 'production' }), {
    ok: true,
    token: 'live_token',
    environment: 'production',
  });
});

test('init options are overlay, light, Turkish, and one-page', () => {
  const options = paddleInitOptions('test_token', 'sandbox', () => {});
  assert.equal(options.token, 'test_token');
  assert.equal(options.environment, 'sandbox');
  assert.deepEqual(options.checkout.settings, {
    displayMode: 'overlay',
    theme: 'light',
    locale: 'tr',
    variant: 'one-page',
  });
  assert.equal('successUrl' in options.checkout.settings, false);
  assert.equal('customer' in options, false);
});

test('checkout open args are one price, quantity 1, and custom data', () => {
  assert.deepEqual(checkoutOpenArgs({ priceId: 'pri_example', plan: 'premium', cycle: 'monthly' }), {
    items: [{ priceId: 'pri_example', quantity: 1 }],
    customData: { plan: 'premium', cycle: 'monthly' },
  });
  assert.deepEqual(checkoutOpenArgs({
    priceId: 'pri_example',
    plan: 'premium',
    cycle: 'monthly',
    email: 'buyer@example.com',
  }), {
    items: [{ priceId: 'pri_example', quantity: 1 }],
    customData: { plan: 'premium', cycle: 'monthly', email: 'buyer@example.com' },
    customer: { email: 'buyer@example.com' },
  });
  const blankEmail = checkoutOpenArgs({
    priceId: 'pri_example',
    plan: 'standart',
    cycle: 'annual',
    email: '   ',
  });
  assert.equal('customer' in blankEmail, false);
  assert.equal('email' in blankEmail.customData, false);

  const trimmedEmail = checkoutOpenArgs({
    priceId: 'pri_example',
    plan: 'standart',
    cycle: 'annual',
    email: '  buyer@example.com  ',
  });
  assert.deepEqual(trimmedEmail.customer, { email: 'buyer@example.com' });
  assert.equal(trimmedEmail.customData.email, 'buyer@example.com');

  const withoutEmail = checkoutOpenArgs({
    priceId: 'pri_example',
    plan: 'standart',
    cycle: 'annual',
    email: null,
  });
  assert.equal('customer' in withoutEmail, false);
  assert.equal('email' in withoutEmail.customData, false);
});

test('the loader calls initialize once and keeps the latest callback', async () => {
  const tokens: string[] = [];
  let emit: (event: { name?: string }) => void = () => {};
  const load = createPaddleLoader(async (options) => {
    tokens.push(options.token);
    emit = options.eventCallback;
    return { Checkout: { open() {} } };
  });
  const seen: string[] = [];
  const first = load(paddleInitOptions('tok', 'sandbox', (event) => seen.push(`first:${event.name}`)));
  const second = load(paddleInitOptions('tok', 'production', (event) => seen.push(`second:${event.name}`)));
  assert.equal(first, second);
  await first;
  assert.deepEqual(tokens, ['tok']);
  emit({ name: 'checkout.error' });
  assert.deepEqual(seen, ['second:checkout.error']);
});

test('only checkout.error changes the page message', () => {
  assert.deepEqual(applyCheckoutEvent('checkout.error', false), { message: CHECKOUT_FAILED, warn: false });
  assert.deepEqual(applyCheckoutEvent('checkout.payment.failed', true), { message: null, warn: false });
  assert.deepEqual(applyCheckoutEvent('checkout.completed', true), { message: null, warn: false });
  assert.deepEqual(applyCheckoutEvent('checkout.warning', false), { message: null, warn: false });
  assert.deepEqual(applyCheckoutEvent('checkout.warning', true), { message: null, warn: true });
  assert.deepEqual(applyCheckoutEvent(undefined, true), { message: null, warn: false });
});

test('isCheckoutOpener requires Checkout.open', () => {
  assert.equal(isCheckoutOpener(null), false);
  assert.equal(isCheckoutOpener({}), false);
  assert.equal(isCheckoutOpener({ Checkout: {} }), false);
  assert.equal(isCheckoutOpener({ Checkout: { open() {} } }), true);
});
