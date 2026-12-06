import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AuthenticatedIdentity } from '../../config/authSession';
import {
  displayNameFromIdentity,
  editionLabel,
  formatProfileDate,
  initialsFromIdentity,
  subscriptionStatusLabel,
} from './profileState';

const BASE_IDENTITY: AuthenticatedIdentity = {
  email: 'yusuf.sargin@gmail.com',
  edition: 'STANDARD',
  firstname: 'Yusuf',
  lastname: 'Sargin',
  gsm: '5551112233',
  paymentStatus: 'PAID',
  isTrial: false,
  expiresAt: '2027-01-15T10:30:00',
  paddleStatus: 'active',
  nextBilledAt: '2027-01-15T10:30:00Z',
  scheduledChangeAction: null,
  scheduledChangeEffectiveAt: null,
};

test('displayNameFromIdentity uses full name when present or email local-part fallback', () => {
  assert.equal(displayNameFromIdentity(BASE_IDENTITY), 'Yusuf Sargin');
  assert.equal(displayNameFromIdentity({ ...BASE_IDENTITY, lastname: null }), 'Yusuf');
  assert.equal(displayNameFromIdentity({ ...BASE_IDENTITY, firstname: '  ', lastname: '' }), 'yusuf.sargin');
});

test('initialsFromIdentity returns 1-2 uppercase characters', () => {
  assert.equal(initialsFromIdentity(BASE_IDENTITY), 'YS');
  assert.equal(initialsFromIdentity({ ...BASE_IDENTITY, lastname: null }), 'Y');
  assert.equal(initialsFromIdentity({ ...BASE_IDENTITY, firstname: null, lastname: null }), 'Y');
});

test('editionLabel formats localized plan names', () => {
  assert.equal(editionLabel('PREMIUM', 'tr'), 'CNC Post (Premium)');
  assert.equal(editionLabel('PREMIUM', 'en'), 'CNC Post (Premium)');
  assert.equal(editionLabel('STANDARD', 'tr'), 'Standart');
  assert.equal(editionLabel('TRIAL', 'tr'), 'Deneme Sürümü');
  assert.equal(editionLabel('TRIAL', 'en'), 'Free Trial');
  assert.equal(editionLabel('FREE', 'tr'), 'Ücretsiz');
  assert.equal(editionLabel('ADMIN', 'en'), 'Admin');
  assert.equal(editionLabel(null, 'tr'), 'Plan Yok');
  assert.equal(editionLabel(null, 'en'), 'No Plan');
});

test('subscriptionStatusLabel handles Paddle statuses, trials, and expirations', () => {
  const now = new Date('2026-12-06T12:00:00Z');
  assert.equal(subscriptionStatusLabel(BASE_IDENTITY, 'tr', now), 'Aktif Abonelik');
  assert.equal(subscriptionStatusLabel({ ...BASE_IDENTITY, paddleStatus: 'past_due' }, 'en', now), 'Payment Past Due');
  assert.equal(subscriptionStatusLabel({ ...BASE_IDENTITY, paddleStatus: 'paused' }, 'tr', now), 'Duraklatıldı');
  assert.equal(
    subscriptionStatusLabel(
      { ...BASE_IDENTITY, paddleStatus: null, isTrial: true, expiresAt: '2026-12-10T00:00:00', paymentStatus: 'NOT_PAID' },
      'tr',
      now,
    ),
    'Ücretsiz Deneme Aktif',
  );
  assert.equal(
    subscriptionStatusLabel(
      { ...BASE_IDENTITY, paddleStatus: null, isTrial: true, expiresAt: '2026-12-01T00:00:00', paymentStatus: 'NOT_PAID' },
      'en',
      now,
    ),
    'Expired',
  );
  assert.equal(
    subscriptionStatusLabel(
      { ...BASE_IDENTITY, paddleStatus: 'canceled', paymentStatus: 'NOT_PAID', expiresAt: '2026-12-01T00:00:00' },
      'tr',
      now,
    ),
    'İptal Edildi',
  );
});

test('formatProfileDate parses ISO dates cleanly and returns null on invalid values', () => {
  assert.ok(formatProfileDate('2027-01-15T10:30:00Z', 'tr')?.includes('2027'));
  assert.ok(formatProfileDate('2027-01-15T10:30:00', 'en')?.includes('2027'));
  assert.equal(formatProfileDate(null, 'tr'), null);
  assert.equal(formatProfileDate('not-a-date', 'tr'), null);
});
