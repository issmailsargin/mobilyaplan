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
