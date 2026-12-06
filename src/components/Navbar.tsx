import React, { useEffect, useRef, useState } from 'react';
import { MobilyaPlanLogo } from './MobilyaPlanLogo';
import { useLanguage } from '../i18n/LanguageContext';
import { LanguageToggle } from './LanguageToggle';
import {
  buildGoogleLoginUrlForPath,
  fetchCheckoutIdentity,
  logoutSession,
  type AuthenticatedIdentity,
} from '../config/authSession';
import { getProductUrl, resolveBrandHomeUrl, resolveProductUrl } from '../config/urls';
import {
  displayNameFromIdentity,
  editionLabel,
  initialsFromIdentity,
} from './profile/profileState';

interface NavbarProps {
  onOpenTrialModal?: () => void;
  onOpenVideoModal?: () => void;
  onNavigateToBlog?: () => void;
  onNavigateHome?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onNavigateToBlog,
  onNavigateHome,
}) => {
  const { t, language, getWhatsAppUrl } = useLanguage();
  const isTr = language === 'tr';
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [appUrl, setAppUrl] = useState<string>(() => getProductUrl(language));
  const [homeUrl, setHomeUrl] = useState<string>(() => resolveBrandHomeUrl(language));
  const [identity, setIdentity] = useState<AuthenticatedIdentity | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setAppUrl(resolveProductUrl(language, window.location.hostname));
    setHomeUrl(resolveBrandHomeUrl(language, window.location.hostname));
    let cancelled = false;
    async function loadIdentity() {
      const res = await fetchCheckoutIdentity();
      if (cancelled) return;
      if (res.status === 'authenticated') {
        const { status: _ignored, ...profile } = res;
        setIdentity(profile);
      } else {
        setIdentity(null);
      }
      setAuthChecked(true);
    }
    void loadIdentity();
    return () => {
      cancelled = true;
    };
  }, [language]);

  useEffect(() => {
    if (!isUserMenuOpen) return;
    function onPointerDown(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isUserMenuOpen]);

  const navLinks = [
    { name: t.nav.comparison, href: '#karsilastirma' },
    { name: t.nav.features, href: '#ozellikler' },
    { name: t.nav.savingsCalc, href: '#tasarruf-hesaplayici' },
    { name: isTr ? 'Atölye Kareleri' : 'Workshop Photos', href: '#galeri' },
    { name: t.nav.pricing, href: '#fiyatlandirma' },
    { name: t.nav.blog, href: '#blog', isBlog: true },
    { name: t.nav.faq, href: '#sss' },
  ];

  const profileHref = isTr ? '/profile' : '/en/profile';
  const loginUrl = buildGoogleLoginUrlForPath(profileHref);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    await logoutSession();
    setIdentity(null);
    setIsUserMenuOpen(false);
    setIsMenuOpen(false);
    setLoggingOut(false);
  }

  const handleLinkClick = (link: { href: string; isBlog?: boolean }) => {
    setIsMenuOpen(false);
    if (onNavigateHome) onNavigateHome();
    if (link.isBlog && onNavigateToBlog) {
      // scroll to blog anchor if on home, or open portal
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 w-full transition-all duration-300 ${
          isScrolled
            ? 'bg-white/95 backdrop-blur-md border-b border-zinc-200/90 py-2.5 sm:py-3 shadow-md'
            : 'bg-white/80 backdrop-blur-sm border-b border-zinc-200/60 py-3 sm:py-4'}
        }`}
      >
        <div className="max-w-[90rem] mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 sm:gap-4 xl:gap-6 min-w-0">
            {/* Dynamic Brand Logo */}
            <a href={homeUrl} className="flex items-center gap-2 sm:gap-3 group min-w-0 shrink">
              <MobilyaPlanLogo className="w-8 h-8 sm:w-10 sm:h-10 shrink-0 group-hover:scale-105 transition-transform duration-200" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-base sm:text-xl font-extrabold tracking-tight text-zinc-900 truncate">
                    {isTr ? (
                      <>Mobilya<span className="text-zinc-500">Plan</span></>
                    ) : (
                      <>Furniture<span className="text-zinc-500">Draw</span></>
                    )}
                  </span>
                  <span className="hidden sm:inline-flex text-[11px] font-mono font-bold uppercase tracking-widest px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-300 shrink-0">
                    WEB CAD
                  </span>
                </div>
                <p className="text-[12px] text-zinc-500 font-mono hidden sm:block">{t.common.brandSubtitle}</p>
              </div>
            </a>

            {/* Quick Links for Desktop */}
            <nav className="hidden xl:flex flex-1 justify-center min-w-0 px-4">
              <div className="inline-flex items-center gap-2 2xl:gap-2.5 bg-zinc-100 p-1.5 rounded-full border border-zinc-200">
              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  className="px-4 py-2 text-[12px] font-semibold text-zinc-600 hover:text-zinc-900 hover:bg-white rounded-full transition-all duration-200 whitespace-nowrap shadow-none hover:shadow-xs"
                >
                  {link.name}
                </a>
              ))}
              </div>
            </nav>

            {/* Right Side Controls */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              {/* Language Switcher Button (TR / EN) */}
              <LanguageToggle variant="compact" />

              {identity ? (
                <div ref={userMenuRef} className="relative hidden md:block">
                  <button
                    type="button"
                    aria-expanded={isUserMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => setIsUserMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-bold text-zinc-900 hover:bg-zinc-100 shadow-xs cursor-pointer"
                  >
                    <span className="h-7 w-7 rounded-lg bg-zinc-900 text-white font-mono font-black text-[11px] flex items-center justify-center shrink-0">
                      {initialsFromIdentity(identity)}
                    </span>
                    <span className="max-w-[140px] truncate">{displayNameFromIdentity(identity)}</span>
                    <i className={`fa-solid fa-chevron-down text-[10px] text-zinc-500 transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`}></i>
                  </button>

                  {isUserMenuOpen ? (
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-64 rounded-2xl border border-zinc-200 bg-white p-2 shadow-xl z-50"
                    >
                      <div className="px-3 py-2.5 border-b border-zinc-100 space-y-1">
                        <p className="text-xs font-black text-zinc-900 truncate">
                          {displayNameFromIdentity(identity)}
                        </p>
                        <p className="text-[11px] font-mono text-zinc-500 truncate">
                          {identity.email}
                        </p>
                        <span className="inline-flex items-center rounded-md bg-zinc-100 border border-zinc-200 px-2 py-0.5 text-[10px] font-mono font-bold text-zinc-800">
                          {editionLabel(identity.edition, language)}
                        </span>
                      </div>
                      <div className="py-1 space-y-0.5">
                        <a
                          href={profileHref}
                          role="menuitem"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 hover:bg-zinc-100"
                        >
                          <i className="fa-solid fa-user text-zinc-500 w-3.5 text-center"></i>
                          <span>{isTr ? 'Profilim' : 'My Profile'}</span>
                        </a>
                        <a
                          href={appUrl}
                          role="menuitem"
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 hover:bg-zinc-100"
                        >
                          <i className="fa-solid fa-arrow-up-right-from-square text-zinc-500 w-3.5 text-center"></i>
                          <span>{isTr ? 'Uygulamayı Aç' : 'Open App'}</span>
                        </a>
                        <a
                          href="/checkout"
                          role="menuitem"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 hover:bg-zinc-100"
                        >
                          <i className="fa-solid fa-credit-card text-zinc-500 w-3.5 text-center"></i>
                          <span>{isTr ? 'Paketler & Ödeme' : 'Plans & Billing'}</span>
                        </a>
                      </div>
                      <div className="pt-1 border-t border-zinc-100">
                        <button
                          type="button"
                          role="menuitem"
                          disabled={loggingOut}
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 cursor-pointer disabled:opacity-60"
                        >
                          <i className="fa-solid fa-right-from-bracket w-3.5 text-center"></i>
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
                    </div>
                  ) : null}
                </div>
              ) : (
                <>
                  {authChecked ? (
                    <a
                      href={loginUrl}
                      className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 px-3.5 py-2.5 text-xs font-bold text-zinc-900 whitespace-nowrap"
                    >
                      <i className="fa-brands fa-google text-xs"></i>
                      <span>{isTr ? 'Giriş Yap' : 'Sign in'}</span>
                    </a>
                  ) : null}

                  <a
                    href={appUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden md:flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-extrabold text-xs shadow-md transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>{t.common.startTrialBtn}</span>
                    <i className="fa-solid fa-arrow-right text-xs"></i>
                  </a>
                </>
              )}

              {/* Hamburger Menu Button */}
              <button
                onClick={() => setIsMenuOpen(true)}
                className="flex xl:hidden items-center justify-center gap-2 w-10 h-10 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-bold transition-all shadow-xs cursor-pointer border border-zinc-300"
                aria-label={t.common.menu}
              >
                <i className="fa-solid fa-bars text-sm text-zinc-800"></i>
                <span className="hidden sm:inline">{t.common.menu}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Off-Canvas Slide Drawer */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop Overlay */}
          <div
            onClick={() => setIsMenuOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
          ></div>

          {/* Slide Drawer Content */}
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-full max-w-md bg-white text-zinc-900 shadow-2xl border-l border-zinc-200 flex flex-col justify-between overflow-y-auto">
              
              {/* Drawer Header */}
              <div className="p-6 border-b border-zinc-200 flex items-center justify-between bg-zinc-50">
                <div className="flex items-center gap-2.5">
                  <MobilyaPlanLogo className="w-9 h-9" />
                  <div>
                    <span className="text-lg font-extrabold text-zinc-900">
                      {isTr ? (
                        <>Mobilya<span className="text-zinc-500">Plan</span></>
                      ) : (
                        <>Furniture<span className="text-zinc-500">Draw</span></>
                      )}
                    </span>
                    <p className="text-xs text-zinc-500 font-mono">{t.common.brandSubtitle}</p>
                  </div>
                </div>

                <button
                  onClick={() => setIsMenuOpen(false)}
                  className="w-9 h-9 rounded-xl bg-white hover:bg-zinc-100 text-zinc-600 flex items-center justify-center transition-colors cursor-pointer border border-zinc-300"
                  aria-label={t.common.close}
                >
                  <i className="fa-solid fa-xmark text-lg text-zinc-800"></i>
                </button>
              </div>

              {/* Drawer Body Items */}
              <div className="p-6 space-y-6 flex-1">

                {identity ? (
                  <div className="bg-zinc-50 p-4 rounded-2xl border border-zinc-200 space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="h-10 w-10 rounded-xl bg-zinc-900 text-white font-mono font-black text-sm flex items-center justify-center shrink-0">
                        {initialsFromIdentity(identity)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-black text-zinc-900 truncate">
                          {displayNameFromIdentity(identity)}
                        </p>
                        <p className="text-xs font-mono text-zinc-500 truncate">
                          {identity.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={profileHref}
                        onClick={() => setIsMenuOpen(false)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-bold text-white"
                      >
                        <i className="fa-solid fa-user text-[11px]"></i>
                        <span>{isTr ? 'Profilim' : 'My Profile'}</span>
                      </a>
                      <button
                        type="button"
                        disabled={loggingOut}
                        onClick={handleLogout}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 cursor-pointer disabled:opacity-60"
                      >
                        <i className="fa-solid fa-right-from-bracket text-[11px]"></i>
                        <span>{isTr ? 'Çıkış Yap' : 'Log out'}</span>
                      </button>
                    </div>
                  </div>
                ) : null}
                
                {/* Language Switcher in Drawer */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider font-mono">Language / Dil</p>
                  <LanguageToggle variant="expanded" />
                </div>

                {/* 1. Quick Stats */}
                <div className="bg-zinc-50 p-4 rounded-2xl border border-zinc-200 space-y-2">
                  <span className="text-xs font-bold text-zinc-900 font-mono">{t.nav.statsHeadline}</span>
                  <p className="text-xs text-zinc-600 leading-relaxed font-normal">
                    {t.nav.statsDesc}
                  </p>
                </div>

                {/* Navigation Links */}
                <div className="space-y-1">
                  <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider px-2 mb-2 font-mono">{t.nav.quickMenu}</p>
                  {navLinks.map((link) => (
                    <a
                      key={link.name}
                      href={link.href}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
                    >
                      <span>{link.name}</span>
                      <i className="fa-solid fa-chevron-right text-xs text-zinc-400"></i>
                    </a>
                  ))}
                </div>

                {/* 3. Contact & Support */}
                <div className="pt-4 border-t border-zinc-200 space-y-3">
                  <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider font-mono">{t.nav.directContact}</p>
                  <a
                    href={getWhatsAppUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-2.5 w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow transition-all"
                  >
                    <i className="fa-brands fa-whatsapp text-base"></i>
                    <span>{t.common.whatsappSupport}</span>
                  </a>
                </div>

              </div>

              {/* Drawer Footer CTA */}
              <div className="p-6 border-t border-zinc-200 bg-zinc-50 space-y-2">
                {!identity && authChecked ? (
                  <a
                    href={loginUrl}
                    onClick={() => setIsMenuOpen(false)}
                    className="w-full py-3 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-900 font-bold text-xs flex items-center justify-center gap-2"
                  >
                    <i className="fa-brands fa-google text-xs"></i>
                    <span>{isTr ? 'Giriş Yap' : 'Sign in'}</span>
                  </a>
                ) : null}
                <a
                  href={appUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full py-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{t.common.startTrialBtn}</span>
                  <i className="fa-solid fa-arrow-right text-xs"></i>
                </a>
              </div>

            </div>
          </div>
        </div>
      )}
    </>
  );
};
