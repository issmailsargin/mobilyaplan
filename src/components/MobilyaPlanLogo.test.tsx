import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import App from '../App';
import { BlogPortal } from './BlogPortal';
import { MobilyaPlanLogo } from './MobilyaPlanLogo';
import { ProductWordmark } from './ProductWordmark';
import { LanguageProvider } from '../i18n/LanguageContext';

test('English logo renders the MobilyaPlan product name', () => {
  const html = renderToStaticMarkup(
    <LanguageProvider initialLanguage="en">
      <MobilyaPlanLogo showText />
    </LanguageProvider>,
  );

  assert.match(html, />MobilyaPlan</);
  assert.match(html, /Mobilya<span class="[^"]*">Plan<\/span>/);
  assert.doesNotMatch(html, /FurnitureDraw|Furniture<span/);
});

test('English app shell renders no retired split wordmark', () => {
  const html = renderToStaticMarkup(<App language="en" />);

  assert.match(html, /MobilyaPlan/);
  assert.doesNotMatch(html, /FurnitureDraw|Furniture<span|Furnituredraw/);
});

test('the shared wordmark always renders MobilyaPlan', () => {
  const html = renderToStaticMarkup(<ProductWordmark mutedClassName="text-zinc-400" />);

  assert.equal(html, 'Mobilya<span class="text-zinc-400">Plan</span>');
});

test('English blog portal renders no retired split wordmark', () => {
  const html = renderToStaticMarkup(
    <LanguageProvider initialLanguage="en">
      <BlogPortal onBackToHome={() => {}} />
    </LanguageProvider>,
  );

  assert.match(html, /MobilyaPlan/);
  assert.doesNotMatch(html, /FurnitureDraw|Furniture<span|Furnituredraw/);
});
