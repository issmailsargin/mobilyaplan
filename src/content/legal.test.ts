import assert from 'node:assert/strict';
import { test } from 'node:test';
import { legalDocument, legalNav } from './legal';

test('terms name RIFAT SARGIN as the sole proprietor of MobilyaPlan', () => {
  const turkish = legalDocument('tr', 'terms');
  const english = legalDocument('en', 'terms');

  assert.equal(turkish.path, '/terms');
  assert.equal(english.path, '/en/terms');
  assert.match(turkish.text, /RIFAT SARGIN/);
  assert.match(english.text, /RIFAT SARGIN/);
  assert.match(turkish.text, /MobilyaPlan/);
  assert.match(english.text, /MobilyaPlan/);
  assert.match(turkish.text, /tek kişi işletme/);
  assert.match(english.text, /sole proprietor/i);
  assert.match(turkish.text, /sarginlar@gmail\.com/);
  assert.match(english.text, /sarginlar@gmail\.com/);
  assert.match(turkish.text, /CAD\/CAM/);
  assert.match(english.text, /CAD\/CAM/);
  assert.match(turkish.text, /3 günlük ücretsiz deneme/);
  assert.match(english.text, /3-day free trial/i);
  assert.doesNotMatch(turkish.text, /Katalogda deneme süresi yoktur/);
  assert.doesNotMatch(english.text, /The catalog has no trial/i);
});

test('refund page separates cancellation from a Paddle-reviewed refund', () => {
  const turkish = legalDocument('tr', 'refund');
  const english = legalDocument('en', 'refund');

  assert.equal(turkish.path, '/refund');
  assert.equal(english.path, '/en/refund');
  assert.match(turkish.text, /İptal, iade değildir/);
  assert.match(english.text, /Cancellation is not a refund/);
  assert.match(turkish.text, /Paddle/);
  assert.match(english.text, /Paddle/);
  assert.match(turkish.text, /paddle\.com\/legal\/refund-policy/);
  assert.match(english.text, /paddle\.com\/legal\/refund-policy/);
  assert.doesNotMatch(turkish.text, /14 gün|otomatik iade vardır|deneme/);
  assert.doesNotMatch(english.text, /14 days|money-back|trial/i);
  assert.match(turkish.text, /sarginlar@gmail\.com/);
  assert.match(english.text, /sarginlar@gmail\.com/);
  assert.match(turkish.text, /WhatsApp \+90 532 715 33 56/);
  assert.match(english.text, /WhatsApp \+90 532 715 33 56/);
});

test('privacy page names the controller and keeps card data with Paddle', () => {
  const turkish = legalDocument('tr', 'privacy');
  const english = legalDocument('en', 'privacy');

  assert.equal(turkish.path, '/privacy');
  assert.equal(english.path, '/en/privacy');
  assert.match(turkish.text, /Veri sorumlusu: RIFAT SARGIN/);
  assert.match(english.text, /Data controller: RIFAT SARGIN/);
  assert.match(turkish.text, /Kart numarası MobilyaPlan’da saklanmaz/);
  assert.match(english.text, /card number is not stored by MobilyaPlan/i);
  assert.match(turkish.text, /sarginlar@gmail\.com/);
  assert.match(english.text, /sarginlar@gmail\.com/);
  assert.match(turkish.text, /WhatsApp \+90 532 715 33 56/);
  assert.match(english.text, /WhatsApp \+90 532 715 33 56/);
});

test('footer links open the three legal pages in the current language', () => {
  assert.deepEqual(legalNav('tr').map((link) => link.href), ['/terms', '/privacy', '/refund']);
  assert.deepEqual(legalNav('en').map((link) => link.href), ['/en/terms', '/en/privacy', '/en/refund']);
  assert.deepEqual(legalNav('tr').map((link) => link.label), [
    'Kullanım Koşulları',
    'Gizlilik Politikası',
    'İade Politikası',
  ]);
  assert.deepEqual(legalNav('en').map((link) => link.label), ['Terms', 'Privacy Policy', 'Refund Policy']);
});
