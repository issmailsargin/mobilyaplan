# Paddle checkout launcher

Date: 2026-12-05
Status: revised after review, not implemented

## Goal

Add a static `/checkout` page that opens Paddle’s overlay checkout for the four MobilyaPlan subscription prices. Paddle renders the payment form, the receipt email, and the success screen. This repo does not take payment details and does not grant product access.

The other thread owns webhooks and access. This page is frontend only.

## What Paddle does

Documented overlay journey ([overlay checkout](https://developer.paddle.com/concepts/sell/overlay-checkout.md), [build an overlay checkout](https://developer.paddle.com/build/checkout/build-overlay-checkout.md)):

1. The page loads Paddle.js and initializes it with a client-side token. Initialization only prepares the library. It draws no plans and no payment form.
2. A button on our page calls `Paddle.Checkout.open()` with one price ID and quantity 1. That call is what opens the payment modal. Paddle has no catalog widget that lists Standart and Premium for us.
3. Paddle opens a modal on top of the page. With the one-page variant, that modal asks for email, country, postal code where required, and payment on a single screen. Paddle also shows the line items and the total, including tax.
4. The customer pays inside that modal. Paddle shows its own success screen and emails the receipt.
5. Paddle creates the subscription. Granting access happens from the webhook, not from this page.

Our page draws the subscription choice: four buttons, or one summary when the URL already names a plan and cycle. Paddle draws the payment modal after a button click. The one exception is `?_ptxn=txn_...`: after initialization, Paddle.js opens that existing transaction by itself. That link still does not render a plan picker.

Colors, logo, and checkout styling stay in the Paddle dashboard under Checkout configuration. This page does not restyle the modal.

A second entry is the default payment link. Paddle builds links shaped as `{default payment link}?_ptxn=txn_...` for transactions and for payment-method updates. After `Paddle.Initialize()`, Paddle.js opens that transaction by itself when `_ptxn` is present. A `Checkout.open()` call that passes `items` on load overrides `_ptxn`, so this page must not open a price on load.

## Catalog

Hardcode these IDs in `src/config/paddleCatalog.ts`. They are the prices supplied for this integration. The client token and `PUBLIC_PADDLE_ENV` must belong to the same Paddle environment as these IDs. Sandbox IDs and live IDs are not interchangeable.

| Plan key | Product | Cycle key | Price ID | Catalog amount |
| --- | --- | --- | --- | --- |
| `standart` | Standart `pro_01m92yc318hartbd9tg90zdfmb` | `monthly` | `pri_01m92yc3bfbdrnfeeagzdfp5mf` | 416.67 TRY |
| `standart` | Standart | `annual` | `pri_01m92yc3y1zg5396686av7a0jt` | 5000 TRY |
| `premium` | Premium / CNC Post `pro_01m92yc49f44ncj3bvwbx7vnsr` | `monthly` | `pri_01m92yc4kdg6cr5x98z8wc6sm3` | 1666.67 TRY |
| `premium` | Premium / CNC Post | `annual` | `pri_01m92yc4yg300982gkdpe1gs22` | 20000 TRY |

Button labels use `Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' })`. The overlay total is the amount the customer pays. The landing page prices stay as they are, including the monthly figures shown there today.

Each open sends quantity 1 and `customData: { plan, cycle }`. The webhook thread should treat the email on the Paddle transaction as the billing email. `customData` is sent from the browser.

## Page

`src/pages/checkout.astro` is its own document. It loads the site CSS and a React island, `src/components/checkout/CheckoutPage.tsx`, with `client:load`. It does not use the homepage `Layout`, so the homepage canonical and JSON-LD stay off this URL. The page sets `robots` to `noindex` and the title to `Ödeme`.

The island reads:

- `import.meta.env.PUBLIC_PADDLE_CLIENT_TOKEN`
- `import.meta.env.PUBLIC_PADDLE_ENV` as `sandbox` or `production`

Declare both on `ImportMetaEnv` in `src/env.d.ts`. Add `.env.example` with empty values. Real tokens stay in `.env`, which is already gitignored.

When the token or the environment is missing or not `sandbox` or `production`, render `Ödeme şu an açılamıyor.` and do not call `initializePaddle`.

Otherwise call `initializePaddle` once. A remount must not call it again. A second call replaces the first settings through `Paddle.Update()`.

```ts
initializePaddle({
  token,
  environment,
  checkout: {
    settings: {
      displayMode: "overlay",
      theme: "light",
      locale: "tr",
      variant: "one-page",
    },
  },
  eventCallback,
});
```

Do not pass `successUrl`. Paddle keeps the customer on its success screen.

Do not pass `customer`. The customer types their email in the overlay. A later change can pass `customer: { email }` into `Checkout.open()` without changing the rest of this page.

### Which checkout opens

Read the query string in the browser.

- `_ptxn` is present: do not call `Checkout.open()`. Show `Ödeme penceresi açılıyor.` Paddle.js opens the transaction from the query parameter.
- `_ptxn` is absent and both `plan` and `cycle` match the catalog, compared case-insensitively: show the Turkish plan name (`Standart` or `Premium`), the cycle (`Aylık` or `Yıllık`), the formatted catalog amount, and one button labeled `Ödemeye geç`. The click calls `Checkout.open()` with that price.
- Anything else, including a missing or unknown `plan` or `cycle`: show four buttons, one per catalog row, each labeled with plan, cycle, and amount. Each button opens its own price. Do not guess a price for a broken query.

Every launcher button stays disabled until `initializePaddle` resolves. A rejected init shows `Ödeme penceresi açılamadı. Lütfen tekrar deneyin.`

### Events

`eventCallback` updates the page only for `checkout.error`: replace the launcher message with `Ödeme penceresi açılamadı. Lütfen tekrar deneyin.` Do not render `detail`, `code`, or any other raw Paddle field.

`checkout.payment.failed` stays inside the overlay. The page does not add a second message.

`checkout.warning` calls `console.warn` only when `import.meta.env.DEV` is true.

`checkout.completed` does not navigate and does not change entitlements.

## Left unchanged

- Pricing card links on the landing page. They still go to the product app.
- No `/checkout/success` route.
- No login redirect, cookie read, or `localStorage` read.
- No `@paddle/paddle-node-sdk`, no webhook route, and no subscription database.

## Deploy and Paddle dashboard

The intended public URL is `https://www.mobilyaplan.app/checkout`. Building this repo does not publish that host. Whoever deploys must serve this static page at that path. If the product SPA also owns `www.mobilyaplan.app`, that host must serve this page for `/checkout` instead of the SPA.

In Paddle, for the same environment as the price IDs:

- Create a client-side token and put it in `PUBLIC_PADDLE_CLIENT_TOKEN`.
- Set the default payment link to `https://www.mobilyaplan.app/checkout`.
- For a live account, approve `www.mobilyaplan.app` under Website approval. Sandbox opens checkout on `localhost` without that approval.

Checkout shows “Something went wrong” when the default payment link is missing, or when a live checkout runs on a domain that is not approved.

## Verification

Run `npm run lint`. Then validate the page with the running-qa-demo workflow. Do not submit a card payment. The pass condition is that a real client-side token lets Paddle.js open the overlay.

Create the token in the same Paddle environment as the price IDs before starting the dev server. Use the Paddle CLI when it is already logged in:

```bash
paddle --environment sandbox client-tokens create --json '{"name": "MobilyaPlan checkout"}' --jq '.data.token'
```

Drop `--environment sandbox` only when the price IDs are live. Put the token in `.env` as `PUBLIC_PADDLE_CLIENT_TOKEN` and set `PUBLIC_PADDLE_ENV` to match. Do not print the token, commit it, or copy it into the QA notes. If the CLI is not logged in, stop and ask for `paddle login` rather than pasting a key into chat.

Capture evidence under `artifacts/<branch-slug>/`, with `/` in the branch name replaced by `-`. Add `artifacts/` to `$(git rev-parse --git-path info/exclude)` when it is not already ignored. Do not edit `.gitignore` and do not commit the screenshots.

This is a new screen. The pricing section is the current entry point.

| Case | Before | After |
| --- | --- | --- |
| Subscription selection | Landing page `#fiyatlandirma` at 1440×900. Overlay is absent because this page does not load Paddle. | `http://localhost:3000/checkout` at 1440×900. Four plan buttons are visible. The overlay is still closed. Initialization alone must not open it. |
| Payment modal | Same `/checkout` frame, overlay closed. | Same URL and viewport after clicking one plan button. Paddle’s overlay is open over the page. |
| Named plan | `http://localhost:3000/checkout?plan=premium&cycle=monthly` before the click. One Premium monthly summary. | Same URL after `Ödemeye geç`. The overlay is open for that price. |

Write `artifacts/<branch-slug>/README.md` with only `# QA Demo: <branch>`, `## How to Reproduce`, and `## Evidence`. The evidence table uses those three cases and local image links. Omit the token from the README. There is no open pull request for this work until one exists; when a PR is open, append `## QA Evidence` with visible `_Upload:_` paths and do not embed the images.

Two checks stay outside the screenshots. With no token, `/checkout` shows `Ödeme şu an açılamıyor.` and does not throw. A URL that includes `_ptxn` does not call `Checkout.open()` from our code. Do not invent a transaction id for the demo.
