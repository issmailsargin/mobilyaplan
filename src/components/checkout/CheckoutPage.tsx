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
