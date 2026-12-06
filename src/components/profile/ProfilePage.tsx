import { useEffect, useState } from 'react';
import {
  buildGoogleLoginUrlForPath,
  fetchCheckoutIdentity,
  logoutSession,
  type AuthenticatedIdentity,
} from '../../config/authSession';
import { getProductUrl, resolveProductUrl } from '../../config/urls';
import { LanguageProvider } from '../../i18n/LanguageContext';
import { MobilyaPlanLogo } from '../MobilyaPlanLogo';
import {
  displayNameFromIdentity,
  editionLabel,
  formatProfileDate,
  initialsFromIdentity,
  subscriptionStatusLabel,
  type ProfileLang,
} from './profileState';

interface ProfilePageProps {
  lang?: ProfileLang;
}

type ProfilePhase = 'checking' | 'unauthenticated' | 'authenticated' | 'error';

export default function ProfilePage({ lang = 'tr' }: ProfilePageProps) {
  const isTr = lang === 'tr';
  const homeHref = isTr ? '/' : '/en';
  const profilePath = isTr ? '/profile' : '/en/profile';
  const loginUrl = buildGoogleLoginUrlForPath(profilePath);

  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<ProfilePhase>('checking');
  const [identity, setIdentity] = useState<AuthenticatedIdentity | null>(null);
  const [appUrl, setAppUrl] = useState<string>(getProductUrl(lang));
  const [loggingOut, setLoggingOut] = useState(false);
  const [justLoggedOut, setJustLoggedOut] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    setMounted(true);
    setAppUrl(resolveProductUrl(lang, window.location.hostname));

    let cancelled = false;
    async function loadProfile() {
      setPhase('checking');
      const res = await fetchCheckoutIdentity();
      if (cancelled) return;

      if (res.status === 'authenticated') {
        const { status: _ignored, ...profile } = res;
        setIdentity(profile);
        setJustLoggedOut(false);
        setPhase('authenticated');
        return;
      }

      if (res.status === 'unauthenticated') {
        setIdentity(null);
        setPhase('unauthenticated');
        return;
      }

      setIdentity(null);
      setPhase('error');
    }

    void loadProfile();
    return () => {
      cancelled = true;
    };
  }, [lang, retryCount]);

  async function onLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    await logoutSession();
    setIdentity(null);
    setJustLoggedOut(true);
    setPhase('unauthenticated');
    setLoggingOut(false);
  }

  if (!mounted) {
    return <main className="min-h-screen bg-white" />;
  }

  const nextBillingFormatted = identity ? formatProfileDate(identity.nextBilledAt, lang) : null;
  const expiresFormatted = identity ? formatProfileDate(identity.expiresAt, lang) : null;
  const scheduledDateFormatted = identity
    ? formatProfileDate(identity.scheduledChangeEffectiveAt, lang)
    : null;

  return (
    <LanguageProvider initialLanguage={lang}>
      <div className="min-h-screen bg-zinc-50 text-zinc-900 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a href={homeHref} className="flex items-center gap-2.5 min-w-0">
            <MobilyaPlanLogo className="w-8 h-8 shrink-0" />
            <span className="text-base sm:text-lg font-extrabold tracking-tight text-zinc-900 truncate">
              {isTr ? (
                <>
                  Mobilya<span className="text-zinc-500">Plan</span>
                </>
              ) : (
                <>
                  Furniture<span className="text-zinc-500">Draw</span>
                </>
              )}
            </span>
          </a>

          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href={homeHref}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-mono font-bold text-zinc-800 hover:bg-zinc-100"
            >
              <i className="fa-solid fa-house text-[11px]"></i>
              <span>{isTr ? 'Ana sayfa' : 'Home'}</span>
            </a>

            <a
              href="/checkout"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-mono font-bold text-zinc-800 hover:bg-zinc-100"
            >
              <i className="fa-solid fa-credit-card text-[11px]"></i>
              <span>{isTr ? 'Paketler & Ödeme' : 'Plans & Billing'}</span>
            </a>

            {phase === 'authenticated' ? (
              <button
                type="button"
                onClick={onLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-mono font-bold text-red-700 hover:bg-red-100 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <i className="fa-solid fa-right-from-bracket text-[11px]"></i>
                <span>
                  {loggingOut
                    ? isTr
                      ? 'Çıkış yapılıyor...'
                      : 'Signing out...'
                    : isTr
                      ? 'Çıkış Yap'
                      : 'Log out'}
                </span>
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="flex-1 py-10 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-zinc-300 text-zinc-800 text-xs font-mono font-bold uppercase tracking-wider">
              <i className="fa-solid fa-user text-zinc-700"></i>
              <span>{isTr ? 'Kullanıcı Profili' : 'User Profile'}</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-zinc-900">
              {isTr ? 'Hesap ve Abonelik Yönetimi' : 'Account & Subscription'}
            </h1>
          </div>

          {justLoggedOut ? (
            <div
              role="status"
              className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-mono font-bold text-emerald-900"
            >
              {isTr
                ? 'Oturumunuz kapatıldı. Farklı bir Google hesabıyla giriş yapabilir veya yeni kayıt akışını başlatabilirsiniz.'
                : 'You have signed out. You can sign in with another Google account or start a fresh registration.'}
            </div>
          ) : null}

          {phase === 'checking' ? (
            <div className="rounded-3xl border border-zinc-200 bg-white p-8 sm:p-10 text-center space-y-4 shadow-xs">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-zinc-900 text-white">
                <i className="fa-solid fa-spinner fa-spin"></i>
              </div>
              <p role="status" className="text-sm font-mono font-bold text-zinc-900">
                {isTr ? 'Oturum kontrol ediliyor...' : 'Checking your session...'}
              </p>
            </div>
          ) : null}

          {phase === 'unauthenticated' ? (
            <div className="rounded-3xl border border-zinc-200 bg-white p-8 sm:p-10 text-center space-y-5 shadow-xs max-w-xl mx-auto">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 border border-zinc-200 text-zinc-800">
                <i className="fa-solid fa-user-lock text-lg"></i>
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-black text-zinc-900">
                  {isTr ? 'Google Hesabınızla Giriş Yapın' : 'Sign In With Google'}
                </h2>
                <p className="text-sm text-zinc-600">
                  {isTr
                    ? 'Profil detaylarınızı, aktif paketinizi ve fatura durumunuzu görmek için giriş yapın. Kaydınız yoksa Google girişi sonrası kayıt adımına yönlendirilirsiniz.'
                    : 'Sign in to view your account details and subscription status. New accounts will be routed to complete registration.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <a
                  href={loginUrl}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-6 py-3.5 text-xs font-mono font-bold text-white hover:bg-zinc-800 shadow-sm"
                >
                  <i className="fa-brands fa-google text-xs"></i>
                  <span>{isTr ? 'Google ile giriş yap' : 'Sign in with Google'}</span>
                </a>
                <a
                  href={homeHref}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 py-3.5 text-xs font-mono font-bold text-zinc-800 hover:bg-zinc-100"
                >
                  <span>{isTr ? 'Ana sayfaya dön' : 'Back to home'}</span>
                </a>
              </div>
            </div>
          ) : null}

          {phase === 'error' ? (
            <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center space-y-5 max-w-xl mx-auto">
              <p role="status" className="text-sm font-mono font-bold text-red-900">
                {isTr
                  ? 'Profil bilgileri yüklenemedi. Lütfen tekrar deneyin veya yeniden giriş yapın.'
                  : 'Unable to load profile details. Please try again or sign in again.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setRetryCount((count) => count + 1)}
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 py-3 text-xs font-mono font-bold text-zinc-900 hover:bg-zinc-100 cursor-pointer"
                >
                  <span>{isTr ? 'Tekrar dene' : 'Try again'}</span>
                </button>
                <a
                  href={loginUrl}
                  className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-xs font-mono font-bold text-white hover:bg-zinc-800"
                >
                  <i className="fa-brands fa-google text-xs"></i>
                  <span>{isTr ? 'Google ile giriş yap' : 'Sign in with Google'}</span>
                </a>
              </div>
            </div>
          ) : null}

          {phase === 'authenticated' && identity ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              <section className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-xs flex flex-col justify-between space-y-6">
                <div className="space-y-6">
                  <div className="flex items-center gap-4 pb-5 border-b border-zinc-100">
                    <div className="h-14 w-14 rounded-2xl bg-zinc-900 text-white flex items-center justify-center text-lg font-mono font-black shrink-0">
                      {initialsFromIdentity(identity)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-xl font-black text-zinc-900 truncate">
                        {displayNameFromIdentity(identity)}
                      </h2>
                      <p className="text-xs sm:text-sm font-mono text-zinc-600 truncate">
                        {identity.email}
                      </p>
                    </div>
                  </div>

                  <dl className="space-y-4 text-sm">
                    <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-3">
                      <dt className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-500">
                        {isTr ? 'Ad Soyad' : 'Full Name'}
                      </dt>
                      <dd className="font-semibold text-zinc-900 text-right">
                        {displayNameFromIdentity(identity)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-3">
                      <dt className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-500">
                        {isTr ? 'E-posta' : 'Email'}
                      </dt>
                      <dd className="font-mono text-xs sm:text-sm font-semibold text-zinc-900 text-right break-all">
                        {identity.email}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-500">
                        {isTr ? 'Telefon' : 'Phone'}
                      </dt>
                      <dd className="font-mono text-xs sm:text-sm font-semibold text-zinc-900 text-right">
                        {identity.gsm ?? (isTr ? 'Kayıtlı değil' : 'Not set')}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="pt-4 border-t border-zinc-100 flex flex-wrap gap-3">
                  <a
                    href={appUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-3 text-xs font-mono font-bold text-white hover:bg-zinc-800"
                  >
                    <span>{isTr ? 'Uygulamayı Aç' : 'Open App'}</span>
                    <i className="fa-solid fa-arrow-up-right-from-square text-[11px]"></i>
                  </a>
                  <button
                    type="button"
                    onClick={onLogout}
                    disabled={loggingOut}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-mono font-bold text-red-700 hover:bg-red-100 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <i className="fa-solid fa-right-from-bracket text-[11px]"></i>
                    <span>
                      {loggingOut
                        ? isTr
                          ? 'Çıkış yapılıyor...'
                          : 'Signing out...'
                        : isTr
                          ? 'Çıkış Yap'
                          : 'Log out'}
                    </span>
                  </button>
                </div>
              </section>

              <section className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-xs flex flex-col justify-between space-y-6">
                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-3 pb-5 border-b border-zinc-100">
                    <div>
                      <p className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-500">
                        {isTr ? 'Mevcut Paket' : 'Current Plan'}
                      </p>
                      <h2 className="text-xl font-black text-zinc-900 mt-1">
                        {editionLabel(identity.edition, lang)}
                      </h2>
                    </div>
                    <span className="inline-flex items-center rounded-full border border-zinc-300 bg-zinc-100 px-3 py-1 text-xs font-mono font-bold text-zinc-800">
                      {subscriptionStatusLabel(identity, lang)}
                    </span>
                  </div>

                  <dl className="space-y-4 text-sm">
                    <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-3">
                      <dt className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-500">
                        {isTr ? 'Ödeme Durumu' : 'Payment Status'}
                      </dt>
                      <dd className="font-mono text-xs sm:text-sm font-semibold text-zinc-900 text-right">
                        {identity.paddleStatus ?? identity.paymentStatus ?? '-'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-500">
                        {nextBillingFormatted
                          ? isTr
                            ? 'Sonraki Fatura'
                            : 'Next Billing'
                          : isTr
                            ? 'Geçerlilik Tarihi'
                            : 'Valid Until'}
                      </dt>
                      <dd className="font-mono text-xs sm:text-sm font-semibold text-zinc-900 text-right">
                        {nextBillingFormatted ?? expiresFormatted ?? '-'}
                      </dd>
                    </div>
                  </dl>

                  {identity.scheduledChangeAction ? (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-mono text-amber-900">
                      {isTr ? 'Planlanan değişiklik: ' : 'Scheduled change: '}
                      <strong>{identity.scheduledChangeAction}</strong>
                      {scheduledDateFormatted ? ` (${scheduledDateFormatted})` : ''}
                    </div>
                  ) : null}
                </div>

                <div className="pt-4 border-t border-zinc-100 flex flex-wrap gap-3">
                  <a
                    href="/checkout"
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-zinc-100 px-4 py-3 text-xs font-mono font-bold text-zinc-900 hover:bg-zinc-200"
                  >
                    <i className="fa-solid fa-credit-card text-[11px]"></i>
                    <span>{isTr ? 'Paket Yükselt / Ödeme Yap' : 'Manage Plan & Checkout'}</span>
                  </a>
                </div>
              </section>
            </div>
          ) : null}
        </div>
      </main>
      </div>
    </LanguageProvider>
  );
}
