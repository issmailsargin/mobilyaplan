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

export function resolveBrandHomeUrl(lang: 'tr' | 'en', hostname?: string): string {
  const rawHost = hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  const host = rawHost.trim().toLowerCase().split(':')[0] ?? '';
  const path = lang === 'en' ? '/en' : '/';

  if (host === 'stg.mobilyaplan.app' || host === 'www.stg.mobilyaplan.app') {
    return `https://www.stg.mobilyaplan.app${path}`;
  }

  if (host === 'stg.furnituredraw.com' || host === 'www.stg.furnituredraw.com') {
    return `https://www.stg.furnituredraw.com${path}`;
  }

  if (host === 'mobilyaplan.app' || host === 'www.mobilyaplan.app' || lang === 'tr') {
    return `https://mobilyaplan.app${path}`;
  }

  return `https://www.furnituredraw.com${path}`;
}
