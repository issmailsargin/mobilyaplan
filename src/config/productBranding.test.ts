import assert from 'node:assert/strict';
import { test } from 'node:test';
import { translations } from '../i18n/translations';
import { getJsonLd, SEO } from './seo';

function stringValues(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(stringValues);
  if (value && typeof value === 'object') return Object.values(value).flatMap(stringValues);
  return [];
}

for (const locale of ['tr', 'en'] as const) {
  test(`${locale} copy and metadata use the MobilyaPlan product name`, () => {
    const copy = stringValues(translations[locale]).join('\n');
    assert.match(copy, /MobilyaPlan/);
    assert.doesNotMatch(copy, /FurnitureDraw|Furnituredraw/);

    assert.equal(translations[locale].common.brandName, 'MobilyaPlan');
    assert.equal(SEO[locale].siteName, 'MobilyaPlan');
    assert.equal(SEO[locale].brandName, 'MobilyaPlan');
    assert.doesNotMatch(JSON.stringify(getJsonLd(locale)), /FurnitureDraw|Furnituredraw/);
  });
}

test('English hero and video headings keep the MobilyaPlan product name', () => {
  assert.equal(
    translations.en.hero.titleLine1,
    'MobilyaPlan • Next-Gen 3D Furniture Design Tool',
  );
  assert.equal(translations.en.hero.videoTitle, 'MobilyaPlan • Quick Start & 2-Minute Demo');
  assert.match(SEO.en.title, /MobilyaPlan$/);
});
