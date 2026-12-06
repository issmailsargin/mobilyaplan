export type Locale = 'tr' | 'en';
export type LegalSlug = 'terms' | 'privacy' | 'refund';

export interface LegalSection {
  heading: string;
  body: string;
}

export interface LegalDocument {
  slug: LegalSlug;
  path: string;
  title: string;
  updated: string;
  sections: LegalSection[];
  text: string;
}

const UPDATED = {
  tr: '7 Aralık 2026',
  en: '7 December 2026',
} as const;

const TERMS: Record<Locale, LegalSection[]> = {
  tr: [
    {
      heading: 'Satıcı',
      body: 'Bu koşullar, RIFAT SARGIN tarafından MobilyaPlan markasıyla sunulan hizmetin kullanımını düzenler. Satıcı bir şirket değildir. Satıcı, tek kişi işletme olarak RIFAT SARGIN’dır.',
    },
    {
      heading: 'Hizmet',
      body: 'MobilyaPlan, mobilya üreticileri, marangozlar ve CNC atölyeleri için tarayıcıda çalışan 3D parametrik mobilya CAD/CAM, parça kesim listesi, plaka nesting optimizasyonu, CNC G-Code üretimi ve 3D dolap görselleştirme yazılımıdır. Kurulum dosyası satılmaz.',
    },
    {
      heading: 'Hesap',
      body: 'Kayıt bir e-posta ile yapılır. Hesabı başkasına devredemez veya yeniden satamazsınız.',
    },
    {
      heading: 'Planlar',
      body: 'Standart ve Premium planları aylık veya yıllık abonelik olarak satılır ve 3 günlük ücretsiz deneme süresi içerir. Güncel fiyatlar bu sitedeki fiyatlandırma bölümündedir. Deneme süresi bitmeden iptal edilmezse, 3 günlük deneme sonunda seçilen dönem ücreti Paddle üzerinden tahsil edilir.',
    },
    {
      heading: 'Ödeme',
      body: 'Tahsilatı satıcı kaydı olan Paddle.com Market Limited yapar. Kart numaranız MobilyaPlan’da saklanmaz.',
    },
    {
      heading: 'Yenileme ve iptal',
      body: 'Abonelik, iptal edilene kadar dönem sonunda yenilenir. İptal, Paddle müşteri portalından yapılır. İptal sonraki yenilemeyi durdurur. İçinde bulunduğunuz dönemin sonuna kadar erişim sürer.',
    },
    {
      heading: 'Mülkiyet',
      body: 'Sizin çizimleriniz size aittir. Yazılım, arayüz ve MobilyaPlan markası RIFAT SARGIN’a aittir.',
    },
    {
      heading: 'İletişim',
      body: 'E-posta: sarginlar@gmail.com • WhatsApp +90 532 715 33 56',
    },
  ],
  en: [
    {
      heading: 'Seller',
      body: 'These terms govern use of the service offered by RIFAT SARGIN under the MobilyaPlan name. The seller is not a company. The seller is RIFAT SARGIN, a sole proprietor.',
    },
    {
      heading: 'Service',
      body: 'MobilyaPlan is browser-based 3D parametric furniture CAD/CAM software for cabinetmakers, carpenters, and CNC workshops. It provides parametric cabinet modeling, cut lists, sheet-nesting optimization, CNC router G-code export, and 3D cabinet visualization. No installable file is sold.',
    },
    {
      heading: 'Account',
      body: 'Registration uses an email address. You may not transfer or resell the account.',
    },
    {
      heading: 'Plans',
      body: 'Standart and Premium plans are sold as monthly or annual subscriptions and include a 3-day free trial. Current prices are shown in the pricing section of this site. Unless canceled before the 3-day trial ends, Paddle charges the selected subscription period when the trial finishes.',
    },
    {
      heading: 'Payment',
      body: 'Paddle.com Market Limited, the merchant of record, collects payment. Your card number is not stored by MobilyaPlan.',
    },
    {
      heading: 'Renewal and cancellation',
      body: 'The subscription renews at the end of each period until you cancel. Cancel in the Paddle customer portal. Cancellation stops the next renewal. Access continues until the end of the period you already paid for.',
    },
    {
      heading: 'Ownership',
      body: 'Your drawings belong to you. The software, interface, and MobilyaPlan name belong to RIFAT SARGIN.',
    },
    {
      heading: 'Contact',
      body: 'Email: sarginlar@gmail.com • WhatsApp +90 532 715 33 56',
    },
  ],
};

const DOCUMENTS: Record<LegalSlug, Record<Locale, { title: string; sections: LegalSection[] }>> = {
  terms: {
    tr: { title: 'Kullanım Koşulları', sections: TERMS.tr },
    en: { title: 'Terms', sections: TERMS.en },
  },
  privacy: {
    tr: {
      title: 'Gizlilik Politikası',
      sections: [
        {
          heading: 'Veri sorumlusu',
          body: 'Veri sorumlusu: RIFAT SARGIN, MobilyaPlan markasıyla.',
        },
        {
          heading: 'Tutulanlar',
          body: 'Hesap e-postası, çizimler ve proje dosyaları, e-posta ve WhatsApp destek yazışmaları, sitenin çalışması için gerekli teknik kayıtlar.',
        },
        {
          heading: 'Ödeme',
          body: 'Kart numarası MobilyaPlan’da saklanmaz. Ödemeyi Paddle işler.',
        },
        {
          heading: 'Amaç',
          body: 'Hizmeti sunmak, aboneliği sürdürmek ve destek vermek.',
        },
        {
          heading: 'Haklar',
          body: 'Verilerinize erişme, düzeltme veya silme talebi için sarginlar@gmail.com adresine yazabilir veya WhatsApp +90 532 715 33 56 hattını kullanabilirsiniz.',
        },
      ],
    },
    en: {
      title: 'Privacy Policy',
      sections: [
        {
          heading: 'Data controller',
          body: 'Data controller: RIFAT SARGIN, trading as MobilyaPlan.',
        },
        {
          heading: 'What we keep',
          body: 'Account email, drawings and project files, email and WhatsApp support messages, and technical records needed to run the site.',
        },
        {
          heading: 'Payment',
          body: 'Your card number is not stored by MobilyaPlan. Paddle processes the payment.',
        },
        {
          heading: 'Purpose',
          body: 'To provide the service, keep the subscription running, and give support.',
        },
        {
          heading: 'Rights',
          body: 'To ask for access, correction, or deletion, email sarginlar@gmail.com or use WhatsApp +90 532 715 33 56.',
        },
      ],
    },
  },
  refund: {
    tr: {
      title: 'İade Politikası',
      sections: [
        {
          heading: 'Kapsam',
          body: 'Bu politika, RIFAT SARGIN’ın MobilyaPlan abonelikleri içindir. Ödemenin satıcı kaydı Paddle.com Market Limited’dir.',
        },
        {
          heading: 'İptal',
          body: 'İptal, iade değildir. İptal, bir sonraki yenilemeyi durdurur. Ödenmiş dönemin kullanılmayan kısmı için otomatik iade yoktur.',
        },
        {
          heading: 'İade talebi',
          body: 'Talepler Paddle tarafından tek tek incelenir. Paddle tam iade, kısmi iade veya ret kararı verebilir. Talep için paddle.net veya ödeme makbuzundaki bağlantıyı kullanın. İşlem e-postası ve işlem numarasını hazır bulundurun.',
        },
        {
          heading: 'Yasal haklar',
          body: 'Bu sayfa, yürürlükteki tüketici haklarını ortadan kaldırmaz. Paddle’ın alıcı iade politikası geçerlidir: https://www.paddle.com/legal/refund-policy',
        },
        {
          heading: 'Destek',
          body: 'E-posta: sarginlar@gmail.com • WhatsApp +90 532 715 33 56',
        },
      ],
    },
    en: {
      title: 'Refund Policy',
      sections: [
        {
          heading: 'Scope',
          body: 'This policy covers MobilyaPlan subscriptions sold by RIFAT SARGIN. Paddle.com Market Limited is the merchant of record for the payment.',
        },
        {
          heading: 'Cancellation',
          body: 'Cancellation is not a refund. Cancellation stops the next renewal. There is no automatic refund for the unused part of a period already paid.',
        },
        {
          heading: 'Refund request',
          body: 'Paddle reviews each request. Paddle may approve a full refund, approve a partial refund, or decline the request. Use paddle.net or the link in your payment receipt. Have the transaction email and transaction number ready.',
        },
        {
          heading: 'Statutory rights',
          body: 'This page does not remove consumer rights that apply to you. Paddle’s buyer refund policy applies: https://www.paddle.com/legal/refund-policy',
        },
        {
          heading: 'Support',
          body: 'Email: sarginlar@gmail.com • WhatsApp +90 532 715 33 56',
        },
      ],
    },
  },
};

export function legalPath(lang: Locale, slug: LegalSlug): string {
  const stem = `/${slug}`;
  return lang === 'en' ? `/en${stem}` : stem;
}

export function legalNav(lang: Locale): Array<{ href: string; label: string }> {
  return (['terms', 'privacy', 'refund'] as const).map((slug) => ({
    href: legalPath(lang, slug),
    label: DOCUMENTS[slug][lang].title,
  }));
}

export function legalDocument(lang: Locale, slug: LegalSlug): LegalDocument {
  const document = DOCUMENTS[slug][lang];
  const sections = document.sections;
  return {
    slug,
    path: legalPath(lang, slug),
    title: document.title,
    updated: UPDATED[lang],
    sections,
    text: [document.title, UPDATED[lang], ...sections.map((section) => `${section.heading} ${section.body}`)].join('\n'),
  };
}
