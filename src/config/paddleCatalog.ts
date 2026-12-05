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
