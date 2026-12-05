import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHECKOUT_FAILED, CHECKOUT_OPENING, CHECKOUT_UNAVAILABLE } from '../../config/paddleClient';
import {
  canLaunchCheckout,
  cardActionLabel,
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
  }), true);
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
