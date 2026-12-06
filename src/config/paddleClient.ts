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

export type CheckoutOpenArgs = {
  items: Array<{ priceId: string; quantity: number }>;
  customData: { plan: PlanKey; cycle: CycleKey; email?: string };
  customer?: { email: string };
};

export function checkoutOpenArgs(input: {
  priceId: string;
  plan: PlanKey;
  cycle: CycleKey;
  email?: string | null;
}): CheckoutOpenArgs {
  const args: CheckoutOpenArgs = {
    items: [{ priceId: input.priceId, quantity: 1 }],
    customData: { plan: input.plan, cycle: input.cycle },
  };
  const email = input.email?.trim() ?? '';
  if (email) {
    args.customData = { ...args.customData, email };
    args.customer = { email };
  }
  return args;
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
    open: (args: CheckoutOpenArgs) => void;
  };
} {
  if (typeof value !== 'object' || value === null) return false;
  const checkout = (value as { Checkout?: { open?: unknown } }).Checkout;
  return typeof checkout?.open === 'function';
}
