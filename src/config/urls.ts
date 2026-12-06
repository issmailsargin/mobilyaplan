export const MARKETING_URL = {
  tr: 'https://www.mobilyaplan.com/',
  en: 'https://www.furnituredraw.com/',
} as const;

export const PRODUCT_URL = {
  tr: 'https://prod.mobilyaplan.app/',
  en: 'https://apps.furnituredraw.com/',
} as const;

export function getProductUrl(lang: 'tr' | 'en') {
  return PRODUCT_URL[lang];
}

export function resolveProductUrl(lang: 'tr' | 'en', hostname?: string): string {
  const rawHost = hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  const host = rawHost.trim().toLowerCase().split(':')[0] ?? '';

  if (host === 'stg.mobilyaplan.app' || host === 'www.stg.mobilyaplan.app') {
    return 'https://stg.mobilyaplan.app/';
  }

  if (host === 'stg.furnituredraw.com' || host === 'www.stg.furnituredraw.com') {
    return 'https://stg.furnituredraw.com/';
  }

  return PRODUCT_URL[lang];
}
