import assert from 'node:assert/strict';
import { test } from 'node:test';
import { translations } from './translations';

test('en and tr pricing plans both keep TRY prices and currency', () => {
  for (const locale of ['tr', 'en'] as const) {
    const { standard, cnc } = translations[locale].pricing.plans;
    assert.equal(standard.monthlyPrice, 600);
    assert.equal(standard.annualPrice, 5000);
    assert.equal(standard.currency, '₺');
    assert.equal(cnc.monthlyPrice, 2000);
    assert.equal(cnc.annualPrice, 20000);
    assert.equal(cnc.currency, '₺');
  }
});
