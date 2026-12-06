import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHECKOUT_FAILED, CHECKOUT_OPENING, CHECKOUT_UNAVAILABLE } from '../../config/paddleClient';
import {
  canLaunchCheckout,
  cardActionLabel,
  resolveUnauthenticatedAction,
  shouldAutoOpenCheckout,
  shouldCallCheckoutOpen,
  shouldRenderPlanCards,
  statusMessage,
} from './checkoutState';

test('the selected card pays and the other card only selects', () => {
  assert.equal(cardActionLabel(true), 'Ödemeye geç');
  assert.equal(cardActionLabel(false), 'Bu planı seç');
  assert.equal(canLaunchCheckout('ready', true), true);
  assert.equal(canLaunchCheckout('ready', false), false);
  assert.equal(canLaunchCheckout('loading', true), false);
  assert.equal(canLaunchCheckout('unavailable', true), false);
  assert.equal(canLaunchCheckout('failed', true), false);
  assert.equal(canLaunchCheckout('ready', true, 'checking'), false);
  assert.equal(canLaunchCheckout('ready', true, 'redirecting'), false);
  assert.equal(canLaunchCheckout('ready', true, 'auth_required'), false);
  assert.equal(canLaunchCheckout('ready', true, 'error'), false);
});

test('unauthenticated users redirect unless _ptxn bypasses or auth_error stops redirect loop', () => {
  assert.equal(resolveUnauthenticatedAction({ transactionId: 'txn_123', authError: false }), 'bypass');
  assert.equal(resolveUnauthenticatedAction({ transactionId: 'txn_123', authError: true }), 'bypass');
  assert.equal(resolveUnauthenticatedAction({ transactionId: null, authError: true }), 'prompt');
  assert.equal(resolveUnauthenticatedAction({ transactionId: null, authError: false }), 'redirect');
});

test('cards hide for _ptxn and open is never called for that url', () => {
  assert.equal(shouldRenderPlanCards('txn_123'), false);
  assert.equal(shouldRenderPlanCards(null), true);
  assert.equal(shouldCallCheckoutOpen({
    transactionId: 'txn_123',
    phase: 'ready',
    isSelected: true,
    userClickedLaunch: true,
  }), false);
  assert.equal(shouldCallCheckoutOpen({
    transactionId: null,
    phase: 'ready',
    isSelected: false,
    userClickedLaunch: true,
  }), false);
  assert.equal(shouldCallCheckoutOpen({
    transactionId: null,
    phase: 'loading',
    isSelected: true,
    userClickedLaunch: true,
  }), false);
  assert.equal(shouldCallCheckoutOpen({
    transactionId: null,
    phase: 'ready',
    isSelected: true,
    userClickedLaunch: false,
  }), false);
  assert.equal(shouldCallCheckoutOpen({
    transactionId: null,
    phase: 'ready',
    isSelected: true,
    userClickedLaunch: true,
    authPhase: 'auth_required',
  }), false);
  assert.equal(shouldCallCheckoutOpen({
    transactionId: null,
    phase: 'ready',
    isSelected: true,
    userClickedLaunch: true,
  }), true);
});

test('a landing buy link opens once when paddle is ready and a plan is selected', () => {
  const ready = {
    launch: true,
    transactionId: null,
    phase: 'ready' as const,
    plan: 'premium',
    alreadyOpened: false,
  };
  assert.equal(shouldAutoOpenCheckout(ready), true);
  assert.equal(shouldAutoOpenCheckout({ ...ready, alreadyOpened: true }), false);
  assert.equal(shouldAutoOpenCheckout({ ...ready, launch: false }), false);
  assert.equal(shouldAutoOpenCheckout({ ...ready, transactionId: 'txn_123' }), false);
  assert.equal(shouldAutoOpenCheckout({ ...ready, phase: 'loading' }), false);
  assert.equal(shouldAutoOpenCheckout({ ...ready, plan: null }), false);
  assert.equal(shouldAutoOpenCheckout({ ...ready, authPhase: 'checking' }), false);
  assert.equal(shouldAutoOpenCheckout({ ...ready, authPhase: 'auth_required' }), false);
});

test('status copy prefers a broken setup, then a paddle error, then an opening transaction', () => {
  assert.equal(statusMessage({
    phase: 'unavailable',
    transactionId: 'txn_123',
    eventMessage: null,
  }), CHECKOUT_UNAVAILABLE);
  assert.equal(statusMessage({
    phase: 'ready',
    transactionId: 'txn_123',
    eventMessage: CHECKOUT_FAILED,
  }), CHECKOUT_FAILED);
  assert.equal(statusMessage({
    phase: 'failed',
    transactionId: null,
    eventMessage: null,
  }), CHECKOUT_FAILED);
  assert.equal(statusMessage({
    phase: 'ready',
    transactionId: 'txn_123',
    eventMessage: null,
  }), CHECKOUT_OPENING);
  assert.equal(statusMessage({
    phase: 'ready',
    transactionId: null,
    eventMessage: null,
  }), null);
});
