# Paddle Checkout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a static `/checkout` page that opens Paddle’s overlay for one of the four MobilyaPlan subscription prices, and point the Turkish pricing buttons at that page.

**Architecture:** Pure functions own the catalog, the query string, the public env check, the `Checkout.open` payload, and the button rules. A React island on its own Astro document calls `initializePaddle` once and opens the overlay only from the selected card’s **Ödemeye geç** button. Paddle draws email, country, payment, tax, and the success screen. This repo does not grant access.

**Tech Stack:** Astro 5.18.2 static site (`output: 'static'`, `trailingSlash: 'never'`), React 19 islands, Tailwind 4, TypeScript with `verbatimModuleSyntax`, `@paddle/paddle-js`, Node’s built-in test runner via `node --import tsx --test`.

This is one subsystem. One plan covers it.

## Global Constraints

- Catalog, hardcoded in `src/config/paddleCatalog.ts`: Standart `pro_01m92yc318hartbd9tg90zdfmb` monthly `pri_01m92yc3bfbdrnfeeagzdfp5mf` 416.67 TRY; Standart annual `pri_01m92yc3y1zg5396686av7a0jt` 5000 TRY; Premium / CNC Post `pro_01m92yc49f44ncj3bvwbx7vnsr` monthly `pri_01m92yc4kdg6cr5x98z8wc6sm3` 1666.67 TRY; Premium / CNC Post annual `pri_01m92yc4yg300982gkdpe1gs22` 20000 TRY.
- The client token and `PUBLIC_PADDLE_ENV` must be the same Paddle environment as those price IDs. Do not guess sandbox versus live. Sandbox IDs and live IDs are not interchangeable.
- `initializePaddle` settings: `displayMode: "overlay"`, `theme: "light"`, `locale: "tr"`, `variant: "one-page"`. Do not pass `successUrl`. Do not pass `customer`.
- `Checkout.open` sends quantity 1 and `customData: { plan, cycle }`. Do not call it on load. `?_ptxn=txn_...` must still be able to auto-open.
- Button amounts use `Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' })`. On this machine that is `₺416,67`, `₺1.666,67`, `₺5.000,00`, and `₺20.000,00`. Do not change the formatter options. Landing-page prices stay as they are, including monthly 500 and 2000 on the Turkish page.
- Missing or invalid token or env: render `Ödeme şu an açılamıyor.` and do not call `initializePaddle`.
- Rejected init and `checkout.error`: `Ödeme penceresi açılamadı. Lütfen tekrar deneyin.` Never render `detail`, `code`, or any other raw Paddle field.
- `_ptxn` present: do not render the plan cards and do not call `Checkout.open()`. Show `Ödeme penceresi açılıyor.`
- `checkout.payment.failed` stays inside the overlay. The page adds no second message.
- `checkout.warning` calls `console.warn` only when `import.meta.env.DEV` is true.
- `checkout.completed` does not navigate and does not change entitlements.
- Checkout document: own page, site CSS, `robots` `noindex`, title `Ödeme`. Do not use the homepage `Layout`. No canonical and no JSON-LD.
- Turkish landing CTAs only: Standart Sürümü Başlat → `/checkout?plan=standart&cycle=annual`; CNC Sürümünü Başlat → `/checkout?plan=premium&cycle=annual`. Remove `Kredi kartı gerekmez` under those two Turkish buttons. The WhatsApp quote block stays.
- English pricing stays on the product app (`https://apps.furnituredraw.com/`), keeps `target="_blank"`, and keeps `No credit card required`. English prices are dollars. This catalog is TRY. Do not send the English page to `/checkout`.
- No `/checkout/success`. No login redirect, cookie read, or `localStorage` read. No `@paddle/paddle-node-sdk`, no webhook route, and no subscription database.
- Real tokens live only in `.env`, which is gitignored. `.env.example` has empty values. Do not print the token, commit it, or copy it into QA notes.
- `initializePaddle` runs once. A remount must not call it again. Buttons that launch checkout stay disabled until that call resolves.
- Query compare is case-insensitive. Unknown or missing `plan` selects nothing. Unknown or missing `cycle` is `annual`.
- Intended public URL is `https://www.mobilyaplan.app/checkout`. Building this repo does not publish that host. Default payment link and website approval are dashboard steps, not code in this repo.
- `npm run lint` is `tsc --noEmit`. `verbatimModuleSyntax` is on. Type-only imports use `import type`.
- QA screenshots go in git-excluded `artifacts/<branch-slug>/`. Add `artifacts/` to `$(git rev-parse --git-path info/exclude)`. Do not edit `.gitignore`. Do not submit a card.

## File structure

- Create `src/config/paddleCatalog.ts` — price IDs, `formatTry`, `readCheckoutQuery`.
- Create `src/config/paddleCatalog.test.ts` — catalog and query tests.
- Create `src/config/paddleClient.ts` — env reader, init options, open payload, one-shot loader, event effect, opener guard.
- Create `src/config/paddleClient.test.ts` — those decisions.
- Create `src/config/pricingLinks.ts` — Turkish checkout hrefs versus English product hrefs.
- Create `src/config/pricingLinks.test.ts`.
- Modify `src/components/PricingSection.tsx` — use the link helper. Do not extract a shared card with checkout. The landing control is an `<a>`. Checkout is a `<button>`.
- Modify `src/env.d.ts` and create `.env.example`.
- Modify `package.json` — `test` script, then `@paddle/paddle-js` in Task 4.
- Create `src/components/checkout/checkoutState.ts` — which label, when the cards render, when open is allowed, which status string wins.
- Create `src/components/checkout/checkoutState.test.ts`.
- Create `src/components/checkout/CheckoutPage.tsx` — the island.
- Create `src/pages/checkout.astro` — the document.
- Do not edit `src/i18n/translations.ts`, `src/layouts/Layout.astro`, `src/astro/index.astro`, or `.gitignore`.

`src/pages/index.astro` and `src/pages/en/index.astro` both render `App`, which renders `PricingSection`. Changing `PricingSection` covers both languages. The language split is inside `pricingLinks.ts`.

---

### Task 1: Paddle catalog and query string

**Files:**
- Create: `src/config/paddleCatalog.ts`
- Create: `src/config/paddleCatalog.test.ts`
- Modify: `package.json` scripts

**Interfaces:**
- Consumes: nothing
- Produces:
  - `export type PlanKey = 'standart' | 'premium'`
  - `export type CycleKey = 'monthly' | 'annual'`
  - `export type CatalogPrice = { plan: PlanKey; cycle: CycleKey; productId: string; priceId: string; amount: number; name: string }`
  - `export const PADDLE_CATALOG: readonly CatalogPrice[]`
  - `export function findPrice(plan: PlanKey, cycle: CycleKey): CatalogPrice`
  - `export function formatTry(amount: number): string`
  - `export function readCheckoutQuery(search: string): { transactionId: string | null; plan: PlanKey | null; cycle: CycleKey }`

- [ ] **Step 1: Write the failing test**

Create `src/config/paddleCatalog.test.ts`:

```ts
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
```

Add the test script to `package.json` scripts:

```json
"test": "node --import tsx --test src/config/paddleCatalog.test.ts"
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --import tsx --test src/config/paddleCatalog.test.ts`

Expected: FAIL. The failure says it cannot find `./paddleCatalog`.

- [ ] **Step 3: Write the minimal implementation**

Create `src/config/paddleCatalog.ts`:

```ts
export type PlanKey = 'standart' | 'premium';
export type CycleKey = 'monthly' | 'annual';

export type CatalogPrice = {
  plan: PlanKey;
  cycle: CycleKey;
  productId: string;
  priceId: string;
  amount: number;
  name: string;
};

export const PADDLE_CATALOG: readonly CatalogPrice[] = [
  {
    plan: 'standart',
    cycle: 'monthly',
    productId: 'pro_01m92yc318hartbd9tg90zdfmb',
    priceId: 'pri_01m92yc3bfbdrnfeeagzdfp5mf',
    amount: 416.67,
    name: 'Standart',
  },
  {
    plan: 'standart',
    cycle: 'annual',
    productId: 'pro_01m92yc318hartbd9tg90zdfmb',
    priceId: 'pri_01m92yc3y1zg5396686av7a0jt',
    amount: 5000,
    name: 'Standart',
  },
  {
    plan: 'premium',
    cycle: 'monthly',
    productId: 'pro_01m92yc49f44ncj3bvwbx7vnsr',
    priceId: 'pri_01m92yc4kdg6cr5x98z8wc6sm3',
    amount: 1666.67,
    name: 'CNC Post',
  },
  {
    plan: 'premium',
    cycle: 'annual',
    productId: 'pro_01m92yc49f44ncj3bvwbx7vnsr',
    priceId: 'pri_01m92yc4yg300982gkdpe1gs22',
    amount: 20000,
    name: 'CNC Post',
  },
];

export function findPrice(plan: PlanKey, cycle: CycleKey): CatalogPrice {
  const price = PADDLE_CATALOG.find((item) => item.plan === plan && item.cycle === cycle);
  if (!price) {
    throw new Error(`Missing catalog price for ${plan} ${cycle}`);
  }
  return price;
}

export function formatTry(amount: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  }).format(amount);
}

export function readCheckoutQuery(search: string): {
  transactionId: string | null;
  plan: PlanKey | null;
  cycle: CycleKey;
} {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const txn = params.get('_ptxn')?.trim() ?? '';
  const planRaw = params.get('plan')?.trim().toLowerCase() ?? '';
  const cycleRaw = params.get('cycle')?.trim().toLowerCase() ?? '';
  const plan = planRaw === 'standart' || planRaw === 'premium' ? planRaw : null;
  const cycle = cycleRaw === 'monthly' || cycleRaw === 'annual' ? cycleRaw : 'annual';
  return {
    transactionId: txn.length > 0 ? txn : null,
    plan,
    cycle,
  };
}
```

- [ ] **Step 4: Run the test and lint**

Run: `npm run test`

Expected: 6 pass.

Run: `npm run lint`

Expected: exit 0. `tsc --noEmit` prints nothing.

- [ ] **Step 5: Commit**

```bash
git add package.json src/config/paddleCatalog.ts src/config/paddleCatalog.test.ts
git commit -m "$(cat <<'EOF'
feat: add the Paddle price catalog

EOF
)"
```

---

### Task 2: Paddle client decisions

**Files:**
- Create: `src/config/paddleClient.ts`
- Create: `src/config/paddleClient.test.ts`
- Modify: `src/env.d.ts`
- Create: `.env.example`
- Modify: `package.json` test script

**Interfaces:**
- Consumes: `PlanKey`, `CycleKey` from `src/config/paddleCatalog.ts`
- Produces:
  - `export const CHECKOUT_UNAVAILABLE = 'Ödeme şu an açılamıyor.'`
  - `export const CHECKOUT_FAILED = 'Ödeme penceresi açılamadı. Lütfen tekrar deneyin.'`
  - `export const CHECKOUT_OPENING = 'Ödeme penceresi açılıyor.'`
  - `export type PaddleEnvironment = 'sandbox' | 'production'`
  - `export function readPaddlePublicEnv(source: { token?: string; environment?: string }): { ok: true; token: string; environment: PaddleEnvironment } | { ok: false }`
  - `export type PaddleCheckoutEvent = { name?: string }`
  - `export type PaddleInitOptions = { token: string; environment: PaddleEnvironment; checkout: { settings: { displayMode: 'overlay'; theme: 'light'; locale: 'tr'; variant: 'one-page' } }; eventCallback: (event: PaddleCheckoutEvent) => void }`
  - `export function paddleInitOptions(token: string, environment: PaddleEnvironment, eventCallback: (event: PaddleCheckoutEvent) => void): PaddleInitOptions`
  - `export function checkoutOpenArgs(input: { priceId: string; plan: PlanKey; cycle: CycleKey }): { items: Array<{ priceId: string; quantity: number }>; customData: { plan: PlanKey; cycle: CycleKey } }`
  - `export function createPaddleLoader(initialize: (options: PaddleInitOptions) => Promise<unknown>): (options: PaddleInitOptions) => Promise<unknown>`
  - `export function applyCheckoutEvent(eventName: string | undefined, dev: boolean): { message: string | null; warn: boolean }`
  - `export function isCheckoutOpener(value: unknown): value is { Checkout: { open: (args: { items: Array<{ priceId: string; quantity: number }>; customData: { plan: PlanKey; cycle: CycleKey } }) => void } }`

- [ ] **Step 1: Write the failing test**

Create `src/config/paddleClient.test.ts`:

```ts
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
```

Replace the `test` script in `package.json` with:

```json
"test": "node --import tsx --test src/config/paddleCatalog.test.ts src/config/paddleClient.test.ts"
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --import tsx --test src/config/paddleClient.test.ts`

Expected: FAIL. The failure says it cannot find `./paddleClient`.

- [ ] **Step 3: Write the minimal implementation**

Replace `src/env.d.ts` with:

```ts
/// <reference path="../.astro/types.d.ts" />

interface ImportMetaEnv {
  readonly PUBLIC_PADDLE_CLIENT_TOKEN: string;
  readonly PUBLIC_PADDLE_ENV: string;
}
```

Create `.env.example`:

```text
PUBLIC_PADDLE_CLIENT_TOKEN=
PUBLIC_PADDLE_ENV=
```

Create `src/config/paddleClient.ts`:

```ts
import type { CycleKey, PlanKey } from './paddleCatalog';

export const CHECKOUT_UNAVAILABLE = 'Ödeme şu an açılamıyor.';
export const CHECKOUT_FAILED = 'Ödeme penceresi açılamadı. Lütfen tekrar deneyin.';
export const CHECKOUT_OPENING = 'Ödeme penceresi açılıyor.';

export type PaddleEnvironment = 'sandbox' | 'production';

export function readPaddlePublicEnv(source: { token?: string; environment?: string }):
  | { ok: true; token: string; environment: PaddleEnvironment }
  | { ok: false } {
  const token = source.token?.trim() ?? '';
  const environment = source.environment?.trim() ?? '';
  if (!token) return { ok: false };
  if (environment !== 'sandbox' && environment !== 'production') return { ok: false };
  return { ok: true, token, environment };
}

export type PaddleCheckoutEvent = { name?: string };

export type PaddleInitOptions = {
  token: string;
  environment: PaddleEnvironment;
  checkout: {
    settings: {
      displayMode: 'overlay';
      theme: 'light';
      locale: 'tr';
      variant: 'one-page';
    };
  };
  eventCallback: (event: PaddleCheckoutEvent) => void;
};

export function paddleInitOptions(
  token: string,
  environment: PaddleEnvironment,
  eventCallback: (event: PaddleCheckoutEvent) => void,
): PaddleInitOptions {
  return {
    token,
    environment,
    checkout: {
      settings: {
        displayMode: 'overlay',
        theme: 'light',
        locale: 'tr',
        variant: 'one-page',
      },
    },
    eventCallback,
  };
}

export function checkoutOpenArgs(input: { priceId: string; plan: PlanKey; cycle: CycleKey }): {
  items: Array<{ priceId: string; quantity: number }>;
  customData: { plan: PlanKey; cycle: CycleKey };
} {
  return {
    items: [{ priceId: input.priceId, quantity: 1 }],
    customData: { plan: input.plan, cycle: input.cycle },
  };
}

export function createPaddleLoader(
  initialize: (options: PaddleInitOptions) => Promise<unknown>,
): (options: PaddleInitOptions) => Promise<unknown> {
  let started: Promise<unknown> | null = null;
  let currentCallback: (event: PaddleCheckoutEvent) => void = () => {};
  return (options) => {
    currentCallback = options.eventCallback;
    if (!started) {
      started = initialize({
        ...options,
        eventCallback: (event) => {
          currentCallback(event);
        },
      });
    }
    return started;
  };
}

export function applyCheckoutEvent(eventName: string | undefined, dev: boolean): {
  message: string | null;
  warn: boolean;
} {
  if (eventName === 'checkout.error') {
    return { message: CHECKOUT_FAILED, warn: false };
  }
  if (eventName === 'checkout.warning') {
    return { message: null, warn: dev };
  }
  return { message: null, warn: false };
}

export function isCheckoutOpener(value: unknown): value is {
  Checkout: {
    open: (args: {
      items: Array<{ priceId: string; quantity: number }>;
      customData: { plan: PlanKey; cycle: CycleKey };
    }) => void;
  };
} {
  if (typeof value !== 'object' || value === null) return false;
  const checkout = (value as { Checkout?: { open?: unknown } }).Checkout;
  return typeof checkout?.open === 'function';
}
```

- [ ] **Step 4: Run the tests and lint**

Run: `npm run test`

Expected: catalog tests and client tests pass.

Run: `npm run lint`

Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
git add package.json src/env.d.ts .env.example src/config/paddleClient.ts src/config/paddleClient.test.ts
git commit -m "$(cat <<'EOF'
feat: add the Paddle checkout client rules

EOF
)"
```

---

### Task 3: Turkish pricing buttons

**Files:**
- Create: `src/config/pricingLinks.ts`
- Create: `src/config/pricingLinks.test.ts`
- Modify: `src/components/PricingSection.tsx`
- Modify: `package.json` test script

**Interfaces:**
- Consumes: `PlanKey` from `src/config/paddleCatalog.ts`. `getProductUrl(language)` from `src/config/urls.ts` still supplies the product URL. Turkish product URL is `https://prod.mobilyaplan.app/`. English product URL is `https://apps.furnituredraw.com/`.
- Produces:
  - `export function ctaLinkProps(language: 'tr' | 'en', plan: PlanKey, productUrl: string): { href: string; target?: '_blank'; rel?: 'noopener noreferrer' }`
  - `export function showNoCardNeeded(language: 'tr' | 'en'): boolean`

- [ ] **Step 1: Write the failing test**

Create `src/config/pricingLinks.test.ts`:

```ts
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
```

Replace the `test` script with:

```json
"test": "node --import tsx --test src/config/paddleCatalog.test.ts src/config/paddleClient.test.ts src/config/pricingLinks.test.ts"
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --import tsx --test src/config/pricingLinks.test.ts`

Expected: FAIL. The failure says it cannot find `./pricingLinks`.

- [ ] **Step 3: Write the helper and wire the pricing section**

Create `src/config/pricingLinks.ts`:

```ts
import type { PlanKey } from './paddleCatalog';

export function ctaLinkProps(
  language: 'tr' | 'en',
  plan: PlanKey,
  productUrl: string,
): { href: string; target?: '_blank'; rel?: 'noopener noreferrer' } {
  if (language === 'tr') {
    return { href: `/checkout?plan=${plan}&cycle=annual` };
  }
  return {
    href: productUrl,
    target: '_blank',
    rel: 'noopener noreferrer',
  };
}

export function showNoCardNeeded(language: 'tr' | 'en'): boolean {
  return language !== 'tr';
}
```

In `src/components/PricingSection.tsx`, add this import next to the existing `getProductUrl` import:

```ts
import { ctaLinkProps, showNoCardNeeded } from '../config/pricingLinks';
```

Keep `const brandUrl = getProductUrl(language);`. Under it, add:

```ts
  const standardLink = ctaLinkProps(language, 'standart', brandUrl);
  const cncLink = ctaLinkProps(language, 'premium', brandUrl);
  const noCardNeeded = showNoCardNeeded(language);
```

Replace the Standart action block (the `<div className="pt-8 mt-8 border-t border-zinc-100 space-y-3">` that wraps the Standart `<a>`) with:

```tsx
            <div className="pt-8 mt-8 border-t border-zinc-100 space-y-3">
              <a
                {...standardLink}
                className="w-full py-4 rounded-xl font-extrabold text-xs sm:text-sm shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer text-center bg-zinc-100 hover:bg-zinc-200 text-zinc-900 border border-zinc-300"
              >
                <span>{standardPlan.cta}</span>
                <i className="fa-solid fa-arrow-right text-xs"></i>
              </a>

              {noCardNeeded ? (
                <p className="text-center text-xs text-zinc-500 font-mono">
                  {t.pricing.noCardNeeded}
                </p>
              ) : null}
            </div>
```

Replace the CNC action block (the `<div className="pt-8 mt-8 border-t border-zinc-800 space-y-3">` that wraps the CNC `<a>`) with:

```tsx
            <div className="pt-8 mt-8 border-t border-zinc-800 space-y-3">
              <a
                {...cncLink}
                className="w-full py-4 rounded-xl font-black text-xs sm:text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer text-center bg-white hover:bg-zinc-100 text-zinc-900"
              >
                <span>{cncPlan.cta}</span>
                <i className="fa-solid fa-arrow-right text-xs"></i>
              </a>

              {noCardNeeded ? (
                <p className="text-center text-xs text-zinc-400 font-mono">
                  {t.pricing.noCardNeeded}
                </p>
              ) : null}
            </div>
```

Leave the WhatsApp block, the card feature lists, `annualPrice`, and `monthlyPrice` as they are. Do not add a cycle toggle to the landing page.

- [ ] **Step 4: Run the tests and lint**

Run: `npm run test`

Expected: pass, including the two new link tests.

Run: `npm run lint`

Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
git add package.json src/config/pricingLinks.ts src/config/pricingLinks.test.ts src/components/PricingSection.tsx
git commit -m "$(cat <<'EOF'
feat: send Turkish pricing buttons to checkout

EOF
)"
```

---

### Task 4: Checkout page

**Files:**
- Create: `src/components/checkout/checkoutState.ts`
- Create: `src/components/checkout/checkoutState.test.ts`
- Create: `src/components/checkout/CheckoutPage.tsx`
- Create: `src/pages/checkout.astro`
- Modify: `package.json` (test script and `@paddle/paddle-js`)

**Interfaces:**
- Consumes: `findPrice`, `formatTry`, `readCheckoutQuery`, `PlanKey`, `CycleKey` from `src/config/paddleCatalog.ts`. `CHECKOUT_UNAVAILABLE`, `CHECKOUT_FAILED`, `CHECKOUT_OPENING`, `readPaddlePublicEnv`, `paddleInitOptions`, `checkoutOpenArgs`, `createPaddleLoader`, `applyCheckoutEvent`, `isCheckoutOpener` from `src/config/paddleClient.ts`. `translations.tr.pricing` from `src/i18n/translations.ts` for names, subtitles, feature lists, `periodMonthly` (`/ ay`), `periodAnnual` (`/ yıl`), `monthlyToggle` (`Aylık Ödeme`), `annualToggle` (`Yıllık Ödeme`), and `popularBadge` (`EN ÇOK TERCİH EDİLEN`).
- Produces:
  - `export type CheckoutPhase = 'unavailable' | 'loading' | 'ready' | 'failed'`
  - `export function cardActionLabel(isSelected: boolean): string`
  - `export function canLaunchCheckout(phase: CheckoutPhase, isSelected: boolean): boolean`
  - `export function shouldRenderPlanCards(transactionId: string | null): boolean`
  - `export function shouldCallCheckoutOpen(input: { transactionId: string | null; phase: CheckoutPhase; isSelected: boolean; userClickedLaunch: boolean }): boolean`
  - `export function statusMessage(input: { phase: CheckoutPhase; transactionId: string | null; eventMessage: string | null }): string | null`
  - The document `src/pages/checkout.astro` and the island `CheckoutPage`

The page is static. `Astro.url.search` is empty at build time, so the island must not trust a server prop for the query. Reading `window` during render breaks hydration. Render an empty shell until a mount effect reads `window.location.search`.

Landing cards are annual-only. Checkout has a cycle toggle, so the assurance line must follow the cycle. Annual Standart: `Yıllık Sürüm • 365 Gün Kesintisiz Erişim`. Annual CNC: `Yıllık Sürüm • Tüm CNC Post İşlemcileri Dahil`. Monthly Standart: `Aylık Sürüm`. Monthly CNC: `Aylık Sürüm • Tüm CNC Post İşlemcileri Dahil`. Amounts on this page come from `formatTry(findPrice(...).amount)`, not from `monthlyPrice` or `annualPrice`.

Do not put the WhatsApp block on this page. It stays on the landing section.

- [ ] **Step 1: Write the failing state test**

Create `src/components/checkout/checkoutState.test.ts`:

```ts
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
```

Replace the `test` script with:

```json
"test": "node --import tsx --test src/config/paddleCatalog.test.ts src/config/paddleClient.test.ts src/config/pricingLinks.test.ts src/components/checkout/checkoutState.test.ts"
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --import tsx --test src/components/checkout/checkoutState.test.ts`

Expected: FAIL. The failure says it cannot find `./checkoutState`.

- [ ] **Step 3: Write checkoutState.ts**

Create `src/components/checkout/checkoutState.ts`:

```ts
import { CHECKOUT_FAILED, CHECKOUT_OPENING, CHECKOUT_UNAVAILABLE } from '../../config/paddleClient';

export type CheckoutPhase = 'unavailable' | 'loading' | 'ready' | 'failed';

export function cardActionLabel(isSelected: boolean): string {
  return isSelected ? 'Ödemeye geç' : 'Bu planı seç';
}

export function canLaunchCheckout(phase: CheckoutPhase, isSelected: boolean): boolean {
  return phase === 'ready' && isSelected;
}

export function shouldRenderPlanCards(transactionId: string | null): boolean {
  return transactionId === null;
}

export function shouldCallCheckoutOpen(input: {
  transactionId: string | null;
  phase: CheckoutPhase;
  isSelected: boolean;
  userClickedLaunch: boolean;
}): boolean {
  if (input.transactionId) return false;
  if (!input.userClickedLaunch) return false;
  return canLaunchCheckout(input.phase, input.isSelected);
}

export function statusMessage(input: {
  phase: CheckoutPhase;
  transactionId: string | null;
  eventMessage: string | null;
}): string | null {
  if (input.phase === 'unavailable') return CHECKOUT_UNAVAILABLE;
  if (input.eventMessage) return input.eventMessage;
  if (input.phase === 'failed') return CHECKOUT_FAILED;
  if (input.transactionId) return CHECKOUT_OPENING;
  return null;
}
```

Run: `npm run test`

Expected: the new checkout state tests pass with the earlier tests.

- [ ] **Step 4: Install Paddle.js**

Run: `npm install @paddle/paddle-js`

Expected: `package.json` and `package-lock.json` list `@paddle/paddle-js`. Do not install `@paddle/paddle-node-sdk`.

- [ ] **Step 5: Write the document and the island**

Create `src/pages/checkout.astro`:

```astro
---
import '../index.css';
import CheckoutPage from '../components/checkout/CheckoutPage';
---

<!doctype html>
<html lang="tr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Ödeme</title>
    <meta name="robots" content="noindex" />
    <link rel="icon" type="image/svg+xml" href="/logo.svg" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
      rel="stylesheet"
    />
    <link
      rel="stylesheet"
      href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
      integrity="sha512-DTOQO9RWCH3ppGqcWaEA1BIZOC6xxalwEsw9c2QQeAIftl+Vegovlnee1c9QX4TctnWMn13TZye+giMm8e2LwA=="
      crossorigin="anonymous"
      referrerpolicy="no-referrer"
    />
  </head>
  <body class="min-h-screen bg-white text-zinc-900 font-sans selection:bg-zinc-900 selection:text-white antialiased">
    <CheckoutPage client:load />
  </body>
</html>
```

Create `src/components/checkout/CheckoutPage.tsx`:

```tsx
import { useEffect, useRef, useState } from 'react';
import { initializePaddle } from '@paddle/paddle-js';
import { findPrice, formatTry, readCheckoutQuery, type CycleKey, type PlanKey } from '../../config/paddleCatalog';
import {
  applyCheckoutEvent,
  checkoutOpenArgs,
  createPaddleLoader,
  isCheckoutOpener,
  paddleInitOptions,
  readPaddlePublicEnv,
} from '../../config/paddleClient';
import { translations } from '../../i18n/translations';
import {
  canLaunchCheckout,
  cardActionLabel,
  shouldCallCheckoutOpen,
  shouldRenderPlanCards,
  statusMessage,
  type CheckoutPhase,
} from './checkoutState';

const loadPaddle = createPaddleLoader((options) => initializePaddle(options));

const pricing = translations.tr.pricing;

type Opener = {
  Checkout: {
    open: (args: ReturnType<typeof checkoutOpenArgs>) => void;
  };
};

export default function CheckoutPage() {
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState(readCheckoutQuery(''));
  const [selected, setSelected] = useState<PlanKey | null>(null);
  const [cycle, setCycle] = useState<CycleKey>('annual');
  const [phase, setPhase] = useState<CheckoutPhase>('loading');
  const [eventMessage, setEventMessage] = useState<string | null>(null);
  const paddleRef = useRef<Opener | null>(null);

  useEffect(() => {
    const nextQuery = readCheckoutQuery(window.location.search);
    setQuery(nextQuery);
    setSelected(nextQuery.plan);
    setCycle(nextQuery.cycle);
    setMounted(true);

    const env = readPaddlePublicEnv({
      token: import.meta.env.PUBLIC_PADDLE_CLIENT_TOKEN,
      environment: import.meta.env.PUBLIC_PADDLE_ENV,
    });
    if (!env.ok) {
      setPhase('unavailable');
      return;
    }

    let cancelled = false;
    setPhase('loading');
    loadPaddle(paddleInitOptions(env.token, env.environment, (event) => {
      const effect = applyCheckoutEvent(event.name, import.meta.env.DEV);
      if (effect.warn) console.warn(event.name ?? 'checkout.warning');
      if (effect.message) setEventMessage(effect.message);
    }))
      .then((paddle) => {
        if (cancelled) return;
        if (!isCheckoutOpener(paddle)) {
          paddleRef.current = null;
          setPhase('failed');
          return;
        }
        paddleRef.current = paddle;
        setPhase('ready');
      })
      .catch(() => {
        if (cancelled) return;
        setPhase('failed');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!mounted) {
    return <main className="min-h-screen bg-white" />;
  }

  const message = statusMessage({
    phase,
    transactionId: query.transactionId,
    eventMessage,
  });
  const showCards = shouldRenderPlanCards(query.transactionId);

  function onCycle(next: CycleKey) {
    setCycle(next);
  }

  function onCardAction(plan: PlanKey) {
    if (selected !== plan) {
      setSelected(plan);
      return;
    }
    if (!shouldCallCheckoutOpen({
      transactionId: query.transactionId,
      phase,
      isSelected: true,
      userClickedLaunch: true,
    })) {
      return;
    }
    const price = findPrice(plan, cycle);
    paddleRef.current?.Checkout.open(checkoutOpenArgs({
      priceId: price.priceId,
      plan,
      cycle,
    }));
  }

  return (
    <main className="py-16 lg:py-24 bg-white text-zinc-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-100 border border-zinc-300 text-zinc-800 text-xs font-mono font-bold uppercase tracking-wider">
            <i className="fa-solid fa-lock text-zinc-700"></i>
            <span>Ödeme</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-zinc-900 tracking-tight leading-tight">
            Atölyenize en uygun paketi seçin, <br />
            <span className="text-zinc-500">sonra ödemeye geçin</span>
          </h1>
          <p className="text-zinc-600 text-base sm:text-lg font-normal">
            Seçili planın ödemesi Paddle penceresinde açılır. Kart bilgisi burada sorulmaz.
          </p>
        </div>

        {message ? (
          <p role="status" className="mb-8 text-center text-sm font-mono text-zinc-700">
            {message}
          </p>
        ) : null}

        {showCards ? (
          <>
            <div className="mb-10 flex items-center justify-center">
              <div className="inline-flex rounded-full border border-zinc-300 bg-zinc-100 p-1 font-mono text-xs font-bold">
                <button
                  type="button"
                  aria-pressed={cycle === 'monthly'}
                  onClick={() => onCycle('monthly')}
                  className={cycle === 'monthly' ? 'rounded-full bg-zinc-900 px-4 py-2 text-white' : 'rounded-full px-4 py-2 text-zinc-700'}
                >
                  {pricing.monthlyToggle}
                </button>
                <button
                  type="button"
                  aria-pressed={cycle === 'annual'}
                  onClick={() => onCycle('annual')}
                  className={cycle === 'annual' ? 'rounded-full bg-zinc-900 px-4 py-2 text-white' : 'rounded-full px-4 py-2 text-zinc-700'}
                >
                  {pricing.annualToggle}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto items-stretch">
              <PlanCard
                plan="standart"
                tone="light"
                selected={selected === 'standart'}
                cycle={cycle}
                phase={phase}
                onAction={onCardAction}
              />
              <PlanCard
                plan="premium"
                tone="dark"
                selected={selected === 'premium'}
                cycle={cycle}
                phase={phase}
                onAction={onCardAction}
              />
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}

function PlanCard({
  plan,
  tone,
  selected,
  cycle,
  phase,
  onAction,
}: {
  plan: PlanKey;
  tone: 'light' | 'dark';
  selected: boolean;
  cycle: CycleKey;
  phase: CheckoutPhase;
  onAction: (plan: PlanKey) => void;
}) {
  const source = plan === 'standart' ? pricing.plans.standard : pricing.plans.cnc;
  const price = findPrice(plan, cycle);
  const actionDisabled = selected && !canLaunchCheckout(phase, true);
  const assurance = assuranceLine(plan, cycle);
  const shell = tone === 'light'
    ? 'rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 relative shadow-md bg-white border border-zinc-200 hover:border-zinc-300'
    : 'rounded-3xl p-6 sm:p-8 pt-8 sm:pt-8 flex flex-col justify-between transition-all duration-300 relative shadow-xl bg-zinc-900 text-white border-2 border-zinc-900 md:-translate-y-2';
  const selectedRing = selected
    ? tone === 'light'
      ? ' ring-2 ring-zinc-900'
      : ' ring-2 ring-amber-400 ring-offset-2'
    : '';

  return (
    <div className={shell + selectedRing}>
      {tone === 'dark' ? (
        <div className="absolute -top-3.5 inset-x-0 flex justify-center px-3 pointer-events-none">
          <div className="inline-flex max-w-full items-center gap-1.5 px-3 sm:px-4 py-1 rounded-full bg-amber-400 text-zinc-950 text-[11px] sm:text-xs font-mono font-black shadow-md tracking-wide sm:tracking-wider uppercase pointer-events-auto">
            <i className="fa-solid fa-star text-[10px] sm:text-xs shrink-0"></i>
            <span className="whitespace-nowrap">{pricing.popularBadge}</span>
          </div>
        </div>
      ) : null}
      <div className="space-y-6">
        <div className={tone === 'light' ? 'space-y-2 border-b border-zinc-100 pb-5' : 'space-y-2 border-b border-zinc-800 pb-5'}>
          <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className={tone === 'light' ? 'text-2xl font-black text-zinc-900' : 'text-2xl font-black text-white'}>
              {source.name}
            </h2>
            <span className={tone === 'light'
              ? 'text-xs font-mono text-zinc-700 uppercase bg-zinc-100 px-2.5 py-1 rounded-lg border border-zinc-200 whitespace-nowrap'
              : 'text-xs font-mono text-zinc-950 font-bold uppercase bg-white px-2.5 py-1 rounded-lg whitespace-nowrap'}
            >
              {tone === 'light' ? 'CAD & Render' : 'FULL CAM & CNC'}
            </span>
          </div>
          <p className={tone === 'light' ? 'text-xs text-zinc-600 leading-relaxed font-normal' : 'text-xs text-zinc-400 leading-relaxed font-normal'}>
            {source.subtitle}
          </p>
        </div>
        <div className="space-y-1">
          <div className="flex items-baseline gap-1.5">
            <span className={tone === 'light'
              ? 'text-4xl sm:text-5xl font-black text-zinc-900 tracking-tight'
              : 'text-4xl sm:text-5xl font-black text-white tracking-tight'}
            >
              {formatTry(price.amount)}
            </span>
            <span className={tone === 'light' ? 'text-xs font-mono text-zinc-500 font-bold' : 'text-xs font-mono text-zinc-400 font-bold'}>
              {cycle === 'monthly' ? pricing.periodMonthly : pricing.periodAnnual}
            </span>
          </div>
          <p className={tone === 'light'
            ? 'text-xs font-mono text-emerald-700 font-bold flex items-start gap-1.5'
            : 'text-xs font-mono text-amber-400 font-bold flex items-start gap-1.5'}
          >
            <i className={tone === 'light'
              ? 'fa-solid fa-circle-check text-xs mt-0.5 shrink-0'
              : 'fa-solid fa-bolt text-xs mt-0.5 shrink-0'}
            ></i>
            <span>{assurance}</span>
          </p>
        </div>
        <ul className={tone === 'light' ? 'space-y-2.5 text-xs text-zinc-700' : 'space-y-2.5 text-xs text-zinc-300'}>
          {source.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2.5">
              <i className={tone === 'light'
                ? 'fa-solid fa-check text-zinc-900 mt-0.5 shrink-0 text-xs'
                : 'fa-solid fa-check text-emerald-400 mt-0.5 shrink-0 text-xs'}
              ></i>
              <span className="leading-snug">{feature}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className={tone === 'light' ? 'pt-8 mt-8 border-t border-zinc-100' : 'pt-8 mt-8 border-t border-zinc-800'}>
        <button
          type="button"
          aria-pressed={selected}
          disabled={actionDisabled}
          onClick={() => onAction(plan)}
          className={(tone === 'light'
            ? 'w-full py-4 rounded-xl font-extrabold text-xs sm:text-sm shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer text-center bg-zinc-100 hover:bg-zinc-200 text-zinc-900 border border-zinc-300'
            : 'w-full py-4 rounded-xl font-black text-xs sm:text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer text-center bg-white hover:bg-zinc-100 text-zinc-900')
            + ' disabled:cursor-not-allowed disabled:opacity-60'}
        >
          <span>{cardActionLabel(selected)}</span>
          <i className="fa-solid fa-arrow-right text-xs"></i>
        </button>
      </div>
    </div>
  );
}

function assuranceLine(plan: PlanKey, cycle: CycleKey): string {
  if (plan === 'standart' && cycle === 'annual') return 'Yıllık Sürüm • 365 Gün Kesintisiz Erişim';
  if (plan === 'premium' && cycle === 'annual') return 'Yıllık Sürüm • Tüm CNC Post İşlemcileri Dahil';
  if (plan === 'premium') return 'Aylık Sürüm • Tüm CNC Post İşlemcileri Dahil';
  return 'Aylık Sürüm';
}
```

`Checkout.open` appears only in `onCardAction`, and only after `shouldCallCheckoutOpen` returns true. There is no open call in the effect. Changing the cycle calls `onCycle` only.

If `npm run lint` reports a type mismatch from `@paddle/paddle-js`, change only the `initializePaddle(options)` adapter line so the object still has the same token, environment, settings, and callback. Do not add `successUrl` or `customer`. Do not change price IDs or the open payload.

- [ ] **Step 6: Run the tests and lint**

Run: `npm run test`

Expected: every test file passes.

Run: `npm run lint`

Expected: exit 0.

There is no browser runner in this task. Do not claim the overlay opens. Task 5 is that check.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json src/pages/checkout.astro src/components/checkout/checkoutState.ts src/components/checkout/checkoutState.test.ts src/components/checkout/CheckoutPage.tsx
git commit -m "$(cat <<'EOF'
feat: add the Paddle overlay checkout page

EOF
)"
```

---

### Task 5: QA demo with a real client token

**Files:**
- Create, and do not commit: `artifacts/<branch-slug>/README.md` and the six PNGs listed below
- Modify, and do not commit: `$(git rev-parse --git-path info/exclude)`
- Create, and do not commit: `.env`

**Interfaces:**
- Consumes: the page from Task 4 and the Turkish links from Task 3. Pre-implementation landing page is commit `9daf1fb`. That commit still sends both Turkish buttons to `https://prod.mobilyaplan.app/`.
- Produces: local evidence that the overlay opens. No application code commit. If `git status` shows only ignored artifact or env files, do not commit.

The planning session left `npm run dev` running at `http://localhost:3000/` in the main checkout. Before this task, stop that process if the execution checkout needs port 3000. Restart the execution app after `.env` exists. Astro reads `PUBLIC_` variables at startup.

- [ ] **Step 1: Confirm the token command without printing a token**

Run: `paddle --help`

If the CLI is missing or not logged in, stop and ask for `paddle login`. Do not paste an API key or a client token into chat.

The spec’s create command is sandbox. Use it only when you have not been told the price IDs are live:

```bash
paddle --environment sandbox client-tokens create --json '{"name": "MobilyaPlan checkout"}' --jq '.data.token'
```

Drop `--environment sandbox` only when the price IDs are confirmed live. If you cannot tell, stop and ask. Do not switch environments because an overlay failed once.

- [ ] **Step 2: Check the missing-token message before writing `.env`**

Start the execution app with no `PUBLIC_PADDLE_CLIENT_TOKEN`. Open `http://localhost:3000/checkout`.

Expected: the page shows `Ödeme şu an açılamıyor.` and the browser console has no exception from `initializePaddle`. This check is not a screenshot case.

- [ ] **Step 3: Write `.env` without echoing the token**

```bash
umask 077
TOKEN="$(paddle --environment sandbox client-tokens create --json '{"name": "MobilyaPlan checkout"}' --jq '.data.token')"
cat > .env << EOF
PUBLIC_PADDLE_CLIENT_TOKEN=${TOKEN}
PUBLIC_PADDLE_ENV=sandbox
EOF
unset TOKEN
```

If the IDs are confirmed live, omit `--environment sandbox` and set `PUBLIC_PADDLE_ENV=production`. Confirm `.env` is ignored with `git check-ignore -q .env`. Do not run `git add -f .env`. Restart the dev server so the new variables load.

- [ ] **Step 4: Prepare the artifact folder**

```bash
BRANCH=$(git branch --show-current)
SLUG=$(printf '%s' "$BRANCH" | tr '/' '-')
DIR="artifacts/$SLUG"
mkdir -p "$DIR"
if ! git check-ignore -q artifacts/; then
  EXCLUDE=$(git rev-parse --git-path info/exclude)
  grep -qxF 'artifacts/' "$EXCLUDE" 2>/dev/null || echo 'artifacts/' >> "$EXCLUDE"
fi
```

- [ ] **Step 5: Capture the landing page from before this work**

```bash
git worktree add /tmp/qa-before-paddle 9daf1fb
```

In that worktree, install dependencies if `node_modules` is missing, then run `npx astro dev --port 3010 --host`. Do not use `npm run dev` there. That script forces port 3000.

Viewport for every shot: 1440×900.

Save `artifacts/$SLUG/01-subscription-selection-before.png` from `http://localhost:3010/#fiyatlandirma`. Scroll until both plan cards, both buttons, and the line `Kredi kartı gerekmez` are visible. The buttons still point at `https://prod.mobilyaplan.app/`.

Stop the port 3010 server and remove the worktree:

```bash
git worktree remove /tmp/qa-before-paddle
```

- [ ] **Step 6: Capture the checkout cases on the execution server**

Use `http://localhost:3000` after the `.env` restart. Wait until the island has replaced the empty shell. Do not type a card number. Do not complete a payment. The pass condition is that Paddle’s overlay is visibly open.

1. `http://localhost:3000/checkout?plan=premium&cycle=annual`. Both cards visible, CNC Post selected (amber ring, button text `Ödemeye geç`), overlay closed. Save `01-subscription-selection-after.png`. Save the same closed frame again as `02-payment-modal-before.png`.
2. Click the button named `Ödemeye geç`. Wait until Paddle’s overlay is open over the page. Save `02-payment-modal-after.png`.
3. Load `http://localhost:3000/checkout?plan=premium&cycle=monthly` in a fresh navigation. Before the click, the CNC card shows `₺1.666,67` and `/ ay`, and the overlay is closed. Save `03-named-plan-before.png`. Click `Ödemeye geç`. Save `03-named-plan-after.png` with the overlay open.

If the overlay shows “Something went wrong”, stop. That means the default payment link is missing, or a live token is being used on a domain that is not approved. Do not invent a fix in code. Sandbox is allowed on `localhost`. A live token is not.

Do not open a URL with a made-up `_ptxn` value. The unit test `shouldCallCheckoutOpen` plus the single `Checkout.open` call in `onCardAction` is that check. Confirm by reading `CheckoutPage.tsx` that the effect never calls `Checkout.open`.

- [ ] **Step 7: Write the README and stop**

Write `artifacts/$SLUG/README.md` with this text, and substitute the real branch name. Stop after the table. Do not mention the token.

```markdown
# QA Demo: <branch>

## How to Reproduce

- URL: `http://localhost:3000/checkout?plan=premium&cycle=annual` at `1440x900`, after `PUBLIC_PADDLE_CLIENT_TOKEN` is loaded by a restarted dev server.
- Before shot for the landing cards is commit `9daf1fb` at `http://localhost:3010/#fiyatlandirma`.
- Click `Ödemeye geç` for the overlay shots. Do not submit a card.
- With no token, `/checkout` shows `Ödeme şu an açılamıyor.` A `_ptxn` URL is covered by `shouldCallCheckoutOpen` and is not opened with a made-up transaction id.

## Evidence

| Case | Before | After |
|---|---|---|
| Subscription selection | Landing `#fiyatlandirma` on `9daf1fb`<br>![Before](./01-subscription-selection-before.png) | Checkout, CNC selected, overlay closed<br>![After](./01-subscription-selection-after.png) |
| Payment modal | Same checkout frame, overlay closed<br>![Before](./02-payment-modal-before.png) | Overlay open<br>![After](./02-payment-modal-after.png) |
| Named plan | `?plan=premium&cycle=monthly` before the click<br>![Before](./03-named-plan-before.png) | Same URL after `Ödemeye geç`<br>![After](./03-named-plan-after.png) |
```

Run: `git status --short`

Expected: `.env` and `artifacts/` do not appear. Do not commit them.

List open PRs for this branch. If none exist, say so and stop. Do not open a PR in this task. If one exists, append `## QA Evidence` to that PR body without removing existing sections. Each cell uses a visible `_Upload:_` path such as `_Upload:_ \`artifacts/<branch-slug>/01-subscription-selection-before.png\``. Do not embed the images in the PR body.

## Deploy handoff (no code)

Whoever publishes the site still has to do this outside the repo, for the same environment as the price IDs:

- Put the client token in the host’s `PUBLIC_PADDLE_CLIENT_TOKEN` and set `PUBLIC_PADDLE_ENV` to match.
- Serve this static page at `https://www.mobilyaplan.app/checkout`. If the product SPA also owns that host, `/checkout` must be this page.
- Set the Paddle default payment link to `https://www.mobilyaplan.app/checkout`.
- For a live account, approve `www.mobilyaplan.app`. Sandbox does not need that approval for `localhost`.

Checkout shows “Something went wrong” when the default payment link is missing, or when a live checkout runs on a domain that is not approved.
