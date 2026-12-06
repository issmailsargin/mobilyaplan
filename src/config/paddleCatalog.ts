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
    amount: 600,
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
    amount: 2000,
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

export type LivePriceIds = {
  standardMonthly?: string;
  standardAnnual?: string;
  premiumMonthly?: string;
  premiumAnnual?: string;
};

export function resolveCatalog(
  environment: 'sandbox' | 'production',
  envSource: LivePriceIds = {},
): { ok: true; catalog: readonly CatalogPrice[] } | { ok: false } {
  if (environment === 'sandbox') {
    return { ok: true, catalog: PADDLE_CATALOG };
  }

  const standardMonthly = envSource.standardMonthly?.trim() ?? '';
  const standardAnnual = envSource.standardAnnual?.trim() ?? '';
  const premiumMonthly = envSource.premiumMonthly?.trim() ?? '';
  const premiumAnnual = envSource.premiumAnnual?.trim() ?? '';

  if (!standardMonthly || !standardAnnual || !premiumMonthly || !premiumAnnual) {
    return { ok: false };
  }

  const livePriceByPlanCycle: Record<`${PlanKey}:${CycleKey}`, string> = {
    'standart:monthly': standardMonthly,
    'standart:annual': standardAnnual,
    'premium:monthly': premiumMonthly,
    'premium:annual': premiumAnnual,
  };

  return {
    ok: true,
    catalog: PADDLE_CATALOG.map((item) => ({
      ...item,
      priceId: livePriceByPlanCycle[`${item.plan}:${item.cycle}`],
    })),
  };
}

export function findPrice(
  plan: PlanKey,
  cycle: CycleKey,
  catalog: readonly CatalogPrice[] = PADDLE_CATALOG,
): CatalogPrice {
  const price = catalog.find((item) => item.plan === plan && item.cycle === cycle);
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

const EMAIL_PARAM = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function readEmailParam(raw: string | null): string | null {
  const email = raw?.trim() ?? '';
  if (email.length === 0 || email.length > 254 || !EMAIL_PARAM.test(email)) return null;
  return email;
}

export function readCheckoutQuery(search: string): {
  transactionId: string | null;
  plan: PlanKey | null;
  cycle: CycleKey;
  launch: boolean;
  email: string | null;
  authError: boolean;
} {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const txn = params.get('_ptxn')?.trim() ?? '';
  const planRaw = params.get('plan')?.trim().toLowerCase() ?? '';
  const cycleRaw = params.get('cycle')?.trim().toLowerCase() ?? '';
  const launchRaw = params.get('launch')?.trim().toLowerCase() ?? '';
  const authErrorRaw = params.get('auth_error')?.trim().toLowerCase() ?? '';
  const plan = planRaw === 'standart' || planRaw === 'premium' ? planRaw : null;
  const cycle = cycleRaw === 'monthly' || cycleRaw === 'annual' ? cycleRaw : 'annual';
  return {
    transactionId: txn.length > 0 ? txn : null,
    plan,
    cycle,
    launch: launchRaw === '1' || launchRaw === 'true',
    email: readEmailParam(params.get('email')),
    authError: authErrorRaw === '1' || authErrorRaw === 'true',
  };
}
