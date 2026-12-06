import React, { useEffect, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { readCheckoutQuery, type CycleKey } from '../config/paddleCatalog';
import { ctaLinkProps, showNoCardNeeded } from '../config/pricingLinks';
import { getProductUrl } from '../config/urls';

interface PricingSectionProps {
  onOpenTrialModal: () => void;
}

function planAssurance(plan: 'standart' | 'premium', cycle: CycleKey, isTr: boolean): string {
  if (plan === 'premium' && cycle === 'annual') {
    return isTr
      ? '3 Gün Ücretsiz Deneme • Yıllık Sürüm • Tüm CNC Post İşlemcileri Dahil'
      : '3-Day Free Trial • Annual Edition • All CNC Post Processors Included';
  }
  if (plan === 'premium') {
    return isTr
      ? '3 Gün Ücretsiz Deneme • Aylık Sürüm • Tüm CNC Post İşlemcileri Dahil'
      : '3-Day Free Trial • Monthly Edition • All CNC Post Processors Included';
  }
  if (cycle === 'annual') {
    return isTr
      ? '3 Gün Ücretsiz Deneme • Yıllık Sürüm • 365 Gün Kesintisiz Erişim'
      : '3-Day Free Trial • Annual Edition • 365 Days Full Access';
  }
  return isTr ? '3 Gün Ücretsiz Deneme • Aylık Sürüm' : '3-Day Free Trial • Monthly Edition';
}

export const PricingSection: React.FC<PricingSectionProps> = () => {
  const { t, language, getWhatsAppUrl } = useLanguage();
  const isTr = language === 'tr';
  const [cycle, setCycle] = useState<CycleKey>('annual');
  const [buyerEmail, setBuyerEmail] = useState<string | null>(null);
  const brandUrl = getProductUrl(language);
  const standardLink = ctaLinkProps(language, 'standart', brandUrl, cycle, buyerEmail);
  const cncLink = ctaLinkProps(language, 'premium', brandUrl, cycle, buyerEmail);
  const noCardNeeded = showNoCardNeeded(language);
  const period = cycle === 'monthly' ? t.pricing.periodMonthly : t.pricing.periodAnnual;

  useEffect(() => {
    setBuyerEmail(readCheckoutQuery(window.location.search).email);
  }, []);

  const standardPlan = t.pricing.plans.standard;
  const cncPlan = t.pricing.plans.cnc;

  return (
    <section id="fiyatlandirma" className="py-20 lg:py-28 bg-white text-zinc-900 border-t border-zinc-200">
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14 space-y-4">
          <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-2 px-3 py-1.5 rounded-full bg-zinc-100 border border-zinc-300 text-zinc-800 text-xs font-mono font-bold uppercase tracking-wider">
            <i className="fa-solid fa-tag text-zinc-700"></i>
            <span>{t.pricing.badge}</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-zinc-900 tracking-tight leading-tight">
            {t.pricing.titleLine1} <br />
            <span className="text-zinc-500">
              {t.pricing.titleLine2}
            </span>
          </h2>

          <p className="text-zinc-600 text-base sm:text-lg font-normal">
            {t.pricing.subtitle}
          </p>

          <div className="pt-2 flex items-center justify-center">
            <div className="inline-flex rounded-full border border-zinc-300 bg-zinc-100 p-1 font-mono text-xs font-bold">
              <button
                type="button"
                aria-pressed={cycle === 'monthly'}
                onClick={() => setCycle('monthly')}
                className={cycle === 'monthly' ? 'rounded-full bg-zinc-900 px-4 py-2 text-white' : 'rounded-full px-4 py-2 text-zinc-700'}
              >
                {t.pricing.monthlyToggle}
              </button>
              <button
                type="button"
                aria-pressed={cycle === 'annual'}
                onClick={() => setCycle('annual')}
                className={cycle === 'annual' ? 'rounded-full bg-zinc-900 px-4 py-2 text-white' : 'rounded-full px-4 py-2 text-zinc-700'}
              >
                {t.pricing.annualToggle}
              </button>
            </div>
          </div>

          {cycle === 'annual' ? (
            <div className="flex items-center justify-center">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-zinc-900 text-white text-xs font-mono font-bold shadow-xs">
                <i className="fa-solid fa-calendar-check text-amber-400"></i>
                <span>{isTr ? 'Yıllık Lisanslama Avantajı' : 'Annual Licensing Advantage'}</span>
              </div>
            </div>
          ) : null}
        </div>

        {/* Pricing Tier Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto items-stretch">
          
          {/* Card 1: Standard Plan */}
          <div className="rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 relative shadow-md bg-white border border-zinc-200 hover:border-zinc-300">
            <div className="space-y-6">
              {/* Plan Header */}
              <div className="space-y-2 border-b border-zinc-100 pb-5">
                <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="text-2xl font-black text-zinc-900">{standardPlan.name}</h3>
                  <span className="text-xs font-mono text-zinc-700 uppercase bg-zinc-100 px-2.5 py-1 rounded-lg border border-zinc-200 whitespace-nowrap">
                    CAD & 3D
                  </span>
                </div>
                <p className="text-xs text-zinc-600 leading-relaxed font-normal">
                  {standardPlan.subtitle}
                </p>
              </div>

              {/* Price Display */}
              <div className="space-y-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl sm:text-5xl font-black text-zinc-900 tracking-tight">
                    {(cycle === 'monthly' ? standardPlan.monthlyPrice : standardPlan.annualPrice).toLocaleString(isTr ? 'tr-TR' : 'en-US')} {standardPlan.currency}
                  </span>
                  <span className="text-xs font-mono text-zinc-500 font-bold">
                    {period}
                  </span>
                </div>
                <p className="text-xs font-mono text-emerald-700 font-bold flex items-start gap-1.5">
                  <i className="fa-solid fa-circle-check text-xs mt-0.5 shrink-0"></i>
                  <span>{planAssurance('standart', cycle, isTr)}</span>
                </p>
              </div>

              {/* Feature Checklist */}
              <div className="space-y-3 pt-2">
                <ul className="space-y-2.5 text-xs text-zinc-700">
                  {standardPlan.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <i className="fa-solid fa-check text-zinc-900 mt-0.5 shrink-0 text-xs"></i>
                      <span className="leading-snug">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Card Action Button */}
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
          </div>

          {/* Card 2: CNC Plan (Popular) */}
          <div className="rounded-3xl p-6 sm:p-8 pt-8 sm:pt-8 flex flex-col justify-between transition-all duration-300 relative shadow-xl bg-zinc-900 text-white border-2 border-zinc-900 md:-translate-y-2">
            
            {/* Most Popular Badge — full-width overlay so the pill can size to its text */}
            <div className="absolute -top-3.5 inset-x-0 flex justify-center px-3 pointer-events-none">
              <div className="inline-flex max-w-full items-center gap-1.5 px-3 sm:px-4 py-1 rounded-full bg-amber-400 text-zinc-950 text-[11px] sm:text-xs font-mono font-black shadow-md tracking-wide sm:tracking-wider uppercase pointer-events-auto">
                <i className="fa-solid fa-star text-[10px] sm:text-xs shrink-0"></i>
                <span className="whitespace-nowrap">{t.pricing.popularBadge}</span>
              </div>
            </div>

            <div className="space-y-6">
              {/* Plan Header */}
              <div className="space-y-2 border-b border-zinc-800 pb-5">
                <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="text-2xl font-black text-white">{cncPlan.name}</h3>
                  <span className="text-xs font-mono text-zinc-950 font-bold uppercase bg-white px-2.5 py-1 rounded-lg whitespace-nowrap">
                    FULL CAM & CNC
                  </span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed font-normal">
                  {cncPlan.subtitle}
                </p>
              </div>

              {/* Price Display */}
              <div className="space-y-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl sm:text-5xl font-black text-white tracking-tight">
                    {(cycle === 'monthly' ? cncPlan.monthlyPrice : cncPlan.annualPrice).toLocaleString(isTr ? 'tr-TR' : 'en-US')} {cncPlan.currency}
                  </span>
                  <span className="text-xs font-mono text-zinc-400 font-bold">
                    {period}
                  </span>
                </div>
                <p className="text-xs font-mono text-amber-400 font-bold flex items-start gap-1.5">
                  <i className="fa-solid fa-bolt text-xs mt-0.5 shrink-0"></i>
                  <span>{planAssurance('premium', cycle, isTr)}</span>
                </p>
              </div>

              {/* Feature Checklist */}
              <div className="space-y-3 pt-2">
                <ul className="space-y-2.5 text-xs text-zinc-300">
                  {cncPlan.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <i className="fa-solid fa-check text-emerald-400 mt-0.5 shrink-0 text-xs"></i>
                      <span className="leading-snug">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Card Action Button */}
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
          </div>

        </div>

        {/* Enterprise & WhatsApp Custom Quote Box */}
        <div className="mt-12 max-w-5xl mx-auto rounded-3xl bg-white border border-zinc-200 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="text-base font-black text-zinc-900">
              {t.pricing.customSetupTitle}
            </h4>
            <p className="text-xs text-zinc-600 max-w-xl font-normal">
              {t.pricing.customSetupDesc}
            </p>
          </div>

          <a
            href={getWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto justify-center px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer shrink-0"
          >
            <i className="fa-brands fa-whatsapp text-base"></i>
            <span>{t.common.whatsappSupport}</span>
          </a>
        </div>

      </div>
    </section>
  );
};
