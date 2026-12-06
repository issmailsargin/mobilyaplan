import type { CycleKey, PlanKey } from './paddleCatalog';

export function ctaLinkProps(
  language: 'tr' | 'en',
  plan: PlanKey,
  productUrl: string,
  cycle: CycleKey = 'annual',
  email: string | null = null,
): { href: string; target?: '_blank'; rel?: 'noopener noreferrer' } {
  if (language === 'tr') {
    const params = new URLSearchParams({ plan, cycle, launch: '1' });
    if (email) params.set('email', email);
    return { href: `/checkout?${params.toString()}` };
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
