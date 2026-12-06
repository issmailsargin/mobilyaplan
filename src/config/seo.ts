import { translations } from '../i18n/translations';
import { MARKETING_URL, SITE_ORIGIN } from './urls';

export type Locale = 'tr' | 'en';

export const LOCALE_PATH: Record<Locale, string> = {
  tr: '/',
  en: '/en',
};

export const SEO = {
  tr: {
    locale: 'tr' as const,
    htmlLang: 'tr',
    ogLocale: 'tr_TR',
    ogLocaleAlternate: 'en_US',
    siteName: 'MobilyaPlan',
    brandName: 'MobilyaPlan',
    title: 'Mobilya Çizim Programı | 3D Dolap, Nesting ve CNC | MobilyaPlan',
    description:
      'Marangozlar ve CNC atölyeleri için bulut tabanlı 3D parametrik mobilya CAD/CAM programı. Dolap tasarımı, akıllı nesting, CNC G-Code ve 3D görselleştirme. 3 gün ücretsiz deneyin.',
    canonical: MARKETING_URL.tr,
    path: LOCALE_PATH.tr,
  },
  en: {
    locale: 'en' as const,
    htmlLang: 'en',
    ogLocale: 'en_US',
    ogLocaleAlternate: 'tr_TR',
    siteName: 'MobilyaPlan',
    brandName: 'MobilyaPlan',
    title: 'Cloud Furniture CAD for Cabinets, Nesting & CNC | MobilyaPlan',
    description:
      '3D parametric furniture CAD/CAM software for workshops and cabinetmakers. Cloud cabinet design, smart sheet nesting, CNC G-code export, and photorealistic 3D previews. Start a 3-day free trial.',
    canonical: MARKETING_URL.en,
    path: LOCALE_PATH.en,
  },
} as const;

export function getJsonLd(lang: Locale) {
  const seo = SEO[lang];
  const t = translations[lang];
  const softwareId = `${seo.canonical}#software`;
  const orgId = `${seo.canonical}#organization`;
  const websiteId = `${seo.canonical}#website`;
  const faqId = `${seo.canonical}#faq`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        '@id': softwareId,
        name: seo.brandName,
        alternateName: lang === 'tr' ? 'Yeni Nesil Mobilya Çizim Programı' : 'Cloud Furniture CAD',
        url: seo.canonical,
        operatingSystem: 'Web Browser, Windows, macOS, Linux, iOS, Android',
        applicationCategory: 'DesignApplication',
        applicationSubCategory: 'CAD/CAM',
        inLanguage: seo.htmlLang,
        description: seo.description,
        offers: {
          '@type': 'Offer',
          name: lang === 'tr' ? '3 Gün Ücretsiz Deneme' : '3-Day Free Trial',
          price: '0',
          priceCurrency: 'TRY',
          description:
            lang === 'tr'
              ? '3 gün ücretsiz deneme süresi dahildir.'
              : 'Includes a 3-day free trial.',
        },
        featureList: t.comparison.highlights.map((item) => item.title),
        publisher: { '@id': orgId },
      },
      {
        '@type': 'Organization',
        '@id': orgId,
        name: seo.brandName,
        url: seo.canonical,
        logo: `${SITE_ORIGIN}/logo.svg`,
        sameAs: [
          'https://www.youtube.com/@mobilyaplan',
          'https://www.facebook.com/MobilyaPlan/',
        ],
        contactPoint: {
          '@type': 'ContactPoint',
          email: 'sarginlar@gmail.com',
          telephone: '+90-532-715-33-56',
          contactType: 'customer service',
          availableLanguage: ['Turkish', 'English'],
        },
      },
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: seo.canonical,
        name: seo.title,
        inLanguage: seo.htmlLang,
        publisher: { '@id': orgId },
      },
      {
        '@type': 'FAQPage',
        '@id': faqId,
        url: `${seo.canonical}#sss`,
        inLanguage: seo.htmlLang,
        mainEntity: t.faq.items.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      },
    ],
  };
}
