/// <reference types="astro/client" />
/// <reference path="../.astro/types.d.ts" />

interface ImportMetaEnv {
  readonly PUBLIC_PADDLE_CLIENT_TOKEN: string;
  readonly PUBLIC_PADDLE_ENV: string;
  readonly PUBLIC_PADDLE_PRICE_STANDARD_MONTHLY?: string;
  readonly PUBLIC_PADDLE_PRICE_STANDARD_ANNUAL?: string;
  readonly PUBLIC_PADDLE_PRICE_PREMIUM_MONTHLY?: string;
  readonly PUBLIC_PADDLE_PRICE_PREMIUM_ANNUAL?: string;
}
