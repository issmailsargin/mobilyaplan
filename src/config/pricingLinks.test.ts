import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ctaLinkProps, showNoCardNeeded } from './pricingLinks';

test('Turkish Standart and CNC buttons open annual checkout on this site', () => {
  assert.deepEqual(ctaLinkProps('tr', 'standart', 'https://prod.mobilyaplan.app/'), {
    href: '/checkout?plan=standart&cycle=annual',
  });
  assert.deepEqual(ctaLinkProps('tr', 'premium', 'https://prod.mobilyaplan.app/'), {
    href: '/checkout?plan=premium&cycle=annual',
  });
  assert.equal(showNoCardNeeded('tr'), false);
});

test('English buttons stay on the product app and keep the no-card line', () => {
  assert.deepEqual(ctaLinkProps('en', 'standart', 'https://apps.furnituredraw.com/'), {
    href: 'https://apps.furnituredraw.com/',
    target: '_blank',
    rel: 'noopener noreferrer',
  });
  assert.deepEqual(ctaLinkProps('en', 'premium', 'https://apps.furnituredraw.com/'), {
    href: 'https://apps.furnituredraw.com/',
    target: '_blank',
    rel: 'noopener noreferrer',
  });
  assert.equal(showNoCardNeeded('en'), true);
});
